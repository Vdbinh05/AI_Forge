import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import React from 'react';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { CodePlaygroundPanel } from '@/components/CodePlaygroundPanel';
import { ExerciseCard } from '@/components/ExerciseCard';
import { MarkdownLesson } from '@/components/MarkdownLesson';
import { MermaidDiagram } from '@/components/MermaidDiagram';
import { ProjectStudioClient } from '@/components/ProjectStudioClient';
import { HARNESS_PYTHON } from '@/lib/code-runner/pyodideHarness';
import { DETAILED_PROJECTS } from '@/lib/content/curriculum';
import {
  loadAllAuthoredLessons,
  loadAllExercises,
  loadAuthoredLessonById,
  loadProjectStudioByIdServer,
} from '@/lib/content/serverContent';
import {
  layoutMermaidFlowchart,
  parseMermaidFlowchart,
} from '@/lib/diagrams/mermaidFlowchart';
import { db } from '@/lib/storage/db';
import type { TestCase } from '@/types/domain';

interface HarnessExecutionItem {
  label: string;
  userCode: string;
  testCases: TestCase[];
}

interface HarnessTestResult {
  id: string;
  nameVi: string;
  visibility: string;
  passed: boolean;
  error: string;
}

interface HarnessExecutionOutput {
  stdout: string;
  stderr: string;
  runtimeError: string;
  testResults: HarnessTestResult[];
}

function resolveVenvPython(): string {
  const winVenv = path.resolve(process.cwd(), '.venv', 'Scripts', 'python.exe');
  if (fs.existsSync(winVenv)) return winVenv;
  const posixVenv = path.resolve(process.cwd(), '.venv', 'bin', 'python');
  if (fs.existsSync(posixVenv)) return posixVenv;
  return 'python';
}

function runHarnessBatch(items: HarnessExecutionItem[]): Record<string, HarnessExecutionOutput> {
  const runnerScript = [
    HARNESS_PYTHON,
    'import json, sys',
    'payload = json.loads(sys.stdin.read())',
    'results = {}',
    'for item in payload:',
    '    raw = _aiforge_execute(item["userCode"], "", json.dumps(item["testCases"]))',
    '    results[item["label"]] = json.loads(raw)',
    'sys.stdout.write(json.dumps(results))',
  ].join('\n');

  const stdout = execFileSync(resolveVenvPython(), ['-c', runnerScript], {
    input: JSON.stringify(items),
    encoding: 'utf8',
    maxBuffer: 16 * 1024 * 1024,
  });

  return JSON.parse(stdout) as Record<string, HarnessExecutionOutput>;
}

describe('Swarm UX & Grader Adversarial Regression Suite', () => {
  beforeEach(async () => {
    await db.exerciseStates.clear();
    await db.codingAttempts.clear();
    await db.lessonProgress.clear();
    await db.projectMilestones.clear();
  });

  afterEach(() => {
    cleanup();
  });

  describe('1. Table Column Minimum Widths & Clean Inline Code (lesson-p07-08 & lesson-eng-05)', () => {
    it('renders lesson-p07-08 retrieval table inside bounded overflow-x container with minimum column widths and 0 KaTeX errors', () => {
      const p0708 = loadAuthoredLessonById('lesson-p07-08');
      expect(p0708).not.toBeNull();

      const { container } = render(
        React.createElement(MarkdownLesson, {
          content: p0708!.stepByStepExplanationMarkdownVi,
        }),
      );

      const scrollWrap = container.querySelector('.table-scroll-container');
      expect(scrollWrap).not.toBeNull();
      expect(scrollWrap!.className).toContain('w-full');
      expect(scrollWrap!.className).toContain('max-w-full');
      expect(scrollWrap!.className).toContain('overflow-x-auto');
      expect(container.querySelectorAll('.katex-error').length).toBe(0);

      const headers = Array.from(scrollWrap!.querySelectorAll('thead th'));
      const cells = Array.from(scrollWrap!.querySelectorAll('tbody td'));
      expect(headers).toHaveLength(4);
      expect(cells).toHaveLength(12);

      for (const th of headers) {
        expect(th.getAttribute('scope')).toBe('col');
        expect(th.className).toContain('min-w-[9.5rem]');
        expect(th.className).toContain('first:min-w-[7rem]');
      }
      for (const td of cells) {
        expect(td.className).toContain('min-w-[9.5rem]');
        expect(td.className).toContain('first:min-w-[7rem]');
      }
    });

    it('renders lesson-eng-05 math terminology table with zero raw ** tokens inside <code> elements', () => {
      const eng05 = loadAuthoredLessonById('lesson-eng-05');
      expect(eng05).not.toBeNull();
      expect(eng05!.diagramMermaidOrSvgNote).toContain('Mệnh đề Toán AI tiếng Anh');

      const { container } = render(
        React.createElement(MarkdownLesson, {
          content: eng05!.stepByStepExplanationMarkdownVi,
        }),
      );

      const table = container.querySelector('table');
      expect(table).not.toBeNull();

      const codeElements = Array.from(table!.querySelectorAll('code'));
      expect(codeElements.length).toBeGreaterThanOrEqual(10);
      for (const codeEl of codeElements) {
        expect(codeEl.textContent ?? '').not.toContain('**');
      }

      const firstColCells = Array.from(table!.querySelectorAll('tbody tr')).map(
        (tr) => tr.querySelectorAll('td')[0]!,
      );
      expect(firstColCells).toHaveLength(5);

      const expectedPrepositions = ['given', 'with respect to', 'onto', 'subject to', 'up to'];
      expectedPrepositions.forEach((prep, idx) => {
        const cell = firstColCells[idx]!;
        expect(cell.textContent ?? '').not.toContain('**');
        const strongTexts = Array.from(cell.querySelectorAll('strong')).map((s) =>
          (s.textContent ?? '').trim(),
        );
        expect(strongTexts).toContain(prep);
      });
    });
  });

  describe('2. Mermaid SVG Vietnamese Diacritics, Token Safety & Edge-to-Node Non-Collision', () => {
    it('preserves native UTF-8 Vietnamese diacritics, Unicode IDs, <title>, and wide scroll hint', () => {
      const unicodeDsl = [
        'flowchart LR',
        '  Đầu_Vào["Đầu vào Tiếng Việt: ể, ộ, ữ, ắ, ệ"] -->|"Chuẩn hóa L2"| Khối_Xử_Lý["Tính tích vô hướng (Dot Product)"]',
        '  Khối_Xử_Lý -->|"Ngưỡng τ = 0.85"| Kết_Quả["Trả về Top-K ứng viên chính xác nhất"]',
      ].join('\n');

      const parsed = parseMermaidFlowchart(unicodeDsl);
      expect(parsed).not.toBeNull();
      expect(parsed!.nodes.size).toBe(3);
      expect(parsed!.nodes.get('Đầu_Vào')?.label).toBe('Đầu vào Tiếng Việt: ể, ộ, ữ, ắ, ệ');
      expect(parsed!.edges[0]?.label).toBe('Chuẩn hóa L2');
      expect(parsed!.edges[1]?.label).toBe('Ngưỡng τ = 0.85');

      const { container } = render(React.createElement(MermaidDiagram, { code: unicodeDsl }));
      const svg = container.querySelector('svg[role="img"]');
      expect(svg).not.toBeNull();
      expect(svg!.querySelector('title')?.textContent).toContain(
        'Đầu vào Tiếng Việt: ể, ộ, ữ, ắ, ệ',
      );
      expect(container.textContent).toContain('↔ Kéo ngang để xem trọn sơ đồ →');
    });

    it('restores accented Vietnamese across all 42 core lesson Mermaid flowcharts without mutating Python tokens or colliding edge labels into nodes', () => {
      const lessonsMap = loadAllAuthoredLessons();
      const mermaidEntries = Object.values(lessonsMap)
        .map((lesson) => {
          const match = lesson.diagramMermaidOrSvgNote?.match(/```mermaid\s*([\s\S]*?)```/);
          return match ? { lessonId: lesson.id, dsl: match[1]!.trim() } : null;
        })
        .filter((item): item is { lessonId: string; dsl: string } => item !== null);

      expect(mermaidEntries).toHaveLength(42);

      const layoutsByLesson = new Map<string, ReturnType<typeof layoutMermaidFlowchart>>();

      for (const { lessonId, dsl } of mermaidEntries) {
        const graph = parseMermaidFlowchart(dsl);
        expect(graph, `Failed to parse Mermaid for ${lessonId}`).not.toBeNull();
        const layout = layoutMermaidFlowchart(graph!);
        layoutsByLesson.set(lessonId, layout);

        const nodeById = new Map(layout.nodes.map((n) => [n.id, n]));

        // Verify zero forward inter-layer edge-label box overlaps against connected node borders
        for (const edge of layout.edges) {
          if (!edge.label || edge.labelLines.length === 0 || edge.isBackEdge) continue;
          const fromNode = nodeById.get(edge.from)!;
          const toNode = nodeById.get(edge.to)!;
          if (fromNode.layer === toNode.layer) continue;

          const labelLeft = edge.labelX - edge.labelWidth / 2;
          const labelRight = edge.labelX + edge.labelWidth / 2;
          const labelTop = edge.labelY - edge.labelHeight / 2;
          const labelBottom = edge.labelY + edge.labelHeight / 2;

          for (const endpoint of [fromNode, toNode]) {
            const overlapsHoriz =
              labelLeft < endpoint.x + endpoint.width && labelRight > endpoint.x;
            const overlapsVert =
              labelTop < endpoint.y + endpoint.height && labelBottom > endpoint.y;
            expect(
              overlapsHoriz && overlapsVert,
              `Edge label "${edge.label}" collided with node "${endpoint.id}" in ${lessonId}`,
            ).toBe(false);
          }
        }
      }

      // Spot-check restored Vietnamese diacritics & preserved Python identifiers
      const dsa01 = layoutsByLesson.get('lesson-dsa-01')!;
      expect(dsa01.nodes.map((n) => n.label)).toContain('Bài toán N >= 10^4 phần tử');
      expect(dsa01.nodes.map((n) => n.label)).toContain('Hoàn thành trong vài mili-giây');
      expect(dsa01.edges.map((e) => e.label)).toContain('~10^8+ phép toán');

      const p0901 = layoutsByLesson.get('lesson-p09-01')!;
      expect(p0901.edges.map((e) => e.label)).toContain('swapaxes(-2, -1)');

      const p0902 = layoutsByLesson.get('lesson-p09-02')!;
      expect(p0902.nodes.some((n) => n.label.includes('pad_keep') && n.label.includes('Kết hợp'))).toBe(
        true,
      );

      const p1003 = layoutsByLesson.get('lesson-p10-03')!;
      expect(p1003.edges.map((e) => e.label)).toContain('Đúng (cả 2 cùng rỗng)');
      expect(p1003.nodes.some((n) => n.label.includes('Tách viền 1px'))).toBe(true);

      const p1101 = layoutsByLesson.get('lesson-p11-01')!;
      expect(p1101.edges.map((e) => e.label)).toEqual(expect.arrayContaining(['Có', 'Không']));
      expect(p1101.nodes.some((n) => n.label.includes('Soi Sơ đồ, Footnote Bảng số'))).toBe(true);

      const dsa09 = layoutsByLesson.get('lesson-dsa-09')!;
      expect(dsa09.nodes.some((n) => n.label.includes('in_deg==0 vào deque'))).toBe(true);

      // English-only diagrams must never have short tokens like "Co" mutated
      const englishGraph = parseMermaidFlowchart('flowchart LR\nA["Vision Encoder"] -->|"Co"| B["Classifier Head"]');
      expect(englishGraph!.edges[0]?.label).toBe('Co');
    });
  });

  describe('3. L4/L5 Hint Headers Without Raw Backticks & Variant-less hasRevealedExplanation UX', () => {
    it('strips raw backticks from CodePlaygroundPanel h2, aria-labels, and L1-L5 hint headers while keeping JSON titleVi intact', () => {
      const allExercises = loadAllExercises();
      const targetIds = [
        'ex-p05-05-debug-scheduler',
        'ex-p05-05-coldstart-adamw-cosine',
        'ex-p05-06-custom-dataset',
      ];

      for (const id of targetIds) {
        const ex = allExercises.find((item) => item.id === id);
        expect(ex).toBeDefined();
        // JSON titleVi keeps backticks so EVIDENCE_INDEX.json hashes stay intact
        expect(ex!.titleVi).toContain('`');

        const { container, unmount } = render(
          React.createElement(ExerciseCard, {
            exercise: ex!,
            hasVariantExercise: false,
          }),
        );

        const h3 = container.querySelector('h3');
        const h2 = container.querySelector('h2');
        const section = container.querySelector('section[aria-label]');
        expect(h3?.textContent ?? '').not.toContain('`');
        expect(h2?.textContent ?? '').not.toContain('`');
        expect(h2?.querySelectorAll('code').length).toBeGreaterThan(0);
        expect(section?.getAttribute('aria-label') ?? '').not.toContain('`');

        // Reveal hints L1 -> L5 and verify hint headers contain no raw backticks
        for (let level = 1; level <= 5; level += 1) {
          const btn = screen.getByRole('button', { name: new RegExp(`Mở gợi ý cấp L${level}`) });
          fireEvent.click(btn);
        }
        expect(container.textContent ?? '').toContain('Mức 5');
        const hintHeaders = Array.from(container.querySelectorAll('.surface-subtle > .font-semibold'));
        expect(hintHeaders).toHaveLength(5);
        for (const header of hintHeaders) {
          expect(header.textContent ?? '').not.toContain('`');
        }

        unmount();
      }

      // Also verify backtick-formatted custom hint.labelVi renders inline <code> without raw backticks
      const sampleEx = allExercises.find((item) => item.id === 'ex-p05-05-coldstart-adamw-cosine')!;
      const customHintEx = {
        ...sampleEx,
        id: 'ex-custom-hint-label-check',
        hints: sampleEx.hints.map((h, i) =>
          i === 0 ? { ...h, labelVi: 'L1 · Kiểm tra `optimizer.step()` trước `scheduler.step()`' } : h,
        ),
      };
      const { container: customContainer } = render(
        React.createElement(CodePlaygroundPanel, {
          titleVi: `Bài code L5: ${customHintEx.titleVi}`,
          initialCode: customHintEx.starterCode ?? '',
          exercise: customHintEx,
          hasVariantExercise: false,
        }),
      );
      fireEvent.click(screen.getByRole('button', { name: /Mở gợi ý cấp L1/ }));
      const firstHintHeader = customContainer.querySelector('.surface-subtle > .font-semibold');
      expect(firstHintHeader?.textContent ?? '').not.toContain('`');
      expect(firstHintHeader?.querySelector('code')?.textContent).toBe('optimizer.step()');
    });

    it('clearly explains permanent MASTERED lock when hasRevealedExplanation is true and hasVariantExercise === false, vs recovery path when true', async () => {
      const allExercises = loadAllExercises();
      const variantLessMcq = allExercises.find((e) => e.id === 'ex-p05-05-mcq-adamw')!;
      expect(variantLessMcq).toBeDefined();

      const wrongIdx = (variantLessMcq.correctOptionIndex! + 1) % variantLessMcq.optionsVi!.length;
      const rightIdx = variantLessMcq.correctOptionIndex!;

      // Omit hasVariantExercise prop to also verify automatic resolution from getLessonVariantsMap('lesson-p05-05') === false
      const { unmount } = render(React.createElement(ExerciseCard, { exercise: variantLessMcq }));

      const radios = screen.getAllByRole('radio');
      fireEvent.click(radios[wrongIdx]!);
      fireEvent.click(screen.getByRole('button', { name: 'Kiểm tra dự đoán' }));

      const revealBtn = await screen.findByRole('button', { name: /Xem giải thích & đáp án/i });
      expect(revealBtn.textContent).toContain(
        'sẽ khóa điểm tự giải độc lập & MASTERED vì bài chưa có biến thể',
      );

      fireEvent.click(revealBtn);

      fireEvent.click(radios[rightIdx]!);
      fireEvent.click(screen.getByRole('button', { name: 'Kiểm tra dự đoán' }));

      await waitFor(() => {
        const statusBox = screen.getByRole('status');
        expect(statusBox.textContent).toContain(
          'Đúng rồi (đã mở giải thích trước khi chọn lại — không tính tự giải độc lập',
        );
        expect(statusBox.textContent).toContain(
          'bài học này chưa có bài biến thể khôi phục nên trạng thái MASTERED sẽ bị khóa tới khi có biến thể hoặc đặt lại tiến độ',
        );
      });

      unmount();

      // Contrast with lesson-p01-01 which HAS a recovery variant
      const variantCapableMcq = allExercises.find(
        (e) =>
          e.lessonId === 'lesson-p01-01' &&
          (e.modality === 'MCQ' || e.modality === 'PREDICT_OUTPUT') &&
          !e.variantOfExerciseId,
      )!;
      expect(variantCapableMcq).toBeDefined();

      const wrongCapIdx =
        (variantCapableMcq.correctOptionIndex! + 1) % variantCapableMcq.optionsVi!.length;
      render(React.createElement(ExerciseCard, { exercise: variantCapableMcq }));

      const capRadios = screen.getAllByRole('radio');
      fireEvent.click(capRadios[wrongCapIdx]!);
      fireEvent.click(screen.getByRole('button', { name: 'Kiểm tra dự đoán' }));

      const capRevealBtn = await screen.findByRole('button', { name: /Xem giải thích & đáp án/i });
      expect(capRevealBtn.textContent).toBe(
        'Xem giải thích & đáp án (sẽ khóa điểm tự giải độc lập)',
      );
      fireEvent.click(capRevealBtn);

      fireEvent.click(capRadios[variantCapableMcq.correctOptionIndex!]!);
      fireEvent.click(screen.getByRole('button', { name: 'Kiểm tra dự đoán' }));

      await waitFor(() => {
        expect(screen.getByRole('status').textContent).toContain(
          'hãy tự giải bài biến thể bên dưới nếu muốn khôi phục điểm tự lực cho MASTERED',
        );
      });
    });
  });

  describe('4. /projects/proj-research-ext Tab 1 Vietnamese Labels, 2x2 Summary & Tab 3 Sanitization', () => {
    it('renders human-readable Vietnamese labels on Tab 1, 2x2 factorial matrix, and sanitized factorial_2x2 on Tab 3', () => {
      const studio = loadProjectStudioByIdServer('proj-research-ext');
      const graphProject = DETAILED_PROJECTS.find((p) => p.id === 'proj-research-ext');
      expect(studio).not.toBeNull();
      expect(graphProject).toBeDefined();

      const { container } = render(
        React.createElement(ProjectStudioClient, {
          projectId: 'proj-research-ext',
          graphProject,
          studio: studio!,
        }),
      );

      const tab1Text = container.textContent ?? '';
      const forbiddenRawKeys = [
        'titleEn:',
        'researchQuestionVi:',
        'literatureBackgroundVi:',
        'hypothesisVi:',
        'datasetVi:',
        'baselinesVi:',
        'experimentalDesignVi:',
        'metricsVi:',
        'resourceEstimateVi:',
        'confoundersVi:',
        'reproducibilityVi:',
        'limitationsVi:',
        'realResearchVsRunningLoraVi:',
      ];
      for (const rawKey of forbiddenRawKeys) {
        expect(tab1Text).not.toContain(rawKey);
      }

      const expectedViLabels = [
        'Câu hỏi nghiên cứu (RQ):',
        'Cơ sở tài liệu & Bài báo nền tảng:',
        'Giả thuyết khoa học (có thể bác bỏ):',
        'Tập dữ liệu & Phân chia chống rò rỉ:',
        'Các mô hình đối chứng (Baselines):',
        'Thiết kế thực nghiệm & Ablation:',
        'Thước đo đánh giá & Độ bất định:',
        'Ước tính tài nguyên (RTX 4060 8GB / RAM):',
        'Biến nhiễu cần kiểm soát (Confounders):',
        'Quy trình tái lập kết quả:',
        'Giới hạn phạm vi nghiên cứu:',
        'Điểm khác biệt của nghiên cứu thật:',
      ];
      for (const label of expectedViLabels) {
        expect(tab1Text).toContain(label);
      }

      // Verify 2x2 Factorial Matrix on Tab 1
      const matrixRegion = screen.getByRole('region', {
        name: 'Ma trận thực nghiệm giai thừa 2x2',
      });
      expect(matrixRegion.textContent).toContain('global_pool_fp32_shortcut_prone');
      expect(matrixRegion.textContent).toContain('global_pool_int8_quant');
      expect(matrixRegion.textContent).toContain('spatial_focus_l2norm_fp32');
      expect(matrixRegion.textContent).toContain('spatial_focus_l2norm_int8_quant');

      // Switch to Tab 3 (Starter vs Reference) and verify form-feed \f sanitization on factorial_2x2
      fireEvent.click(screen.getByRole('tab', { name: /Starter vs Reference/i }));
      const tab3Text = container.textContent ?? '';
      expect(tab3Text).toContain('factorial_2x2');
      expect(tab3Text).not.toContain('\\factorial_2x2');
      expect(tab3Text).not.toContain('\x0c');
      expect(tab3Text).not.toMatch(/[^f]actorial_2x2/);
    });
  });

  describe('5. Strengthened tc-3 Coding Exercises — Reference Pass & Adversarial Boundary/Formula-Bug Rejection', () => {
    it('passes 3/3 on reference solutions and catches hardcoded boundary returns plus subtle formula bugs specifically via tc-3', () => {
      const allExercises = loadAllExercises();
      const targetIds = [
        'ex-p02-03-coldstart-parse-reqs',
        'ex-p03-01-linear-combo',
        'ex-p03-02-coldstart-two-layer',
        'ex-p03-05-coldstart-multiclass-bayes',
        'ex-p03-08-debug-gd-sign',
      ] as const;

      // Adversarial inspector mutants that PASS tc-1 & tc-2 (2/2 before fix) and MUST FAIL tc-3
      const adversarialTc3OnlyMutants: Record<(typeof targetIds)[number], string[]> = {
        'ex-p02-03-coldstart-parse-reqs': [
          // Hardcoded tc-1 output after validating ==
          [
            'def parse_pinned_requirements(text: str) -> dict[str, str]:',
            '    for raw in text.splitlines():',
            '        clean = raw.split("#", 1)[0].strip()',
            '        if not clean:',
            '            continue',
            '        if "==" not in clean:',
            '            raise ValueError("unpinned")',
            '        name, ver = clean.split("==", 1)',
            '        if not name.strip() or not ver.strip() or "=" in ver:',
            '            raise ValueError("invalid")',
            '    return {"numpy": "2.1.3", "torch": "2.6.0"}',
          ].join('\n'),
          // Fails to override later duplicate key (keeps first occurrence instead of overriding)
          [
            'def parse_pinned_requirements(text: str) -> dict[str, str]:',
            '    out = {}',
            '    for raw in text.splitlines():',
            '        clean = raw.split("#", 1)[0].strip()',
            '        if not clean:',
            '            continue',
            '        if "==" not in clean:',
            '            raise ValueError("unpinned")',
            '        name, ver = clean.split("==", 1)',
            '        k, v = name.strip().lower(), ver.strip()',
            '        if not k or not v or "=" in v:',
            '            raise ValueError("invalid")',
            '        if k not in out:',
            '            out[k] = v',
            '    return out',
          ].join('\n'),
        ],
        'ex-p03-01-linear-combo': [
          // Hardcoded tc-1 output after shape guard
          [
            'import numpy as np',
            'def combine_features(w1, v1, w2, v2):',
            '    a, b = np.asarray(v1, dtype=float), np.asarray(v2, dtype=float)',
            '    if a.ndim != 1 or b.ndim != 1 or a.shape != b.shape:',
            '        raise ValueError("bad shape")',
            '    return np.array([3.0, 0.0], dtype=float)',
          ].join('\n'),
          // Subtle bug: uses abs(w1) which passes tc-1 (w1=0.5 > 0) & tc-2, caught by negative w1=-1.5 in tc-3
          [
            'import numpy as np',
            'def combine_features(w1, v1, w2, v2):',
            '    a, b = np.asarray(v1, dtype=float), np.asarray(v2, dtype=float)',
            '    if a.ndim != 1 or b.ndim != 1 or a.shape != b.shape:',
            '        raise ValueError("bad shape")',
            '    return abs(w1) * a + w2 * b',
          ].join('\n'),
        ],
        'ex-p03-02-coldstart-two-layer': [
          // Hardcoded tc-1 output after full dimension validation
          [
            'import numpy as np',
            'def two_stage_affine(X, W1, b1, W2, b2):',
            '    X, W1, b1 = np.asarray(X, dtype=float), np.asarray(W1, dtype=float), np.asarray(b1, dtype=float)',
            '    W2, b2 = np.asarray(W2, dtype=float), np.asarray(b2, dtype=float)',
            '    if X.ndim != 2 or W1.ndim != 2 or W2.ndim != 2 or b1.ndim != 1 or b2.ndim != 1:',
            '        raise ValueError("ndim")',
            '    if X.shape[1] != W1.shape[1] or W1.shape[0] != b1.shape[0] or W1.shape[0] != W2.shape[1] or W2.shape[0] != b2.shape[0]:',
            '        raise ValueError("shape")',
            '    return np.array([[7.0, 5.0], [7.0, 5.0]])',
          ].join('\n'),
          // Subtle formula bug: omits + b1 in layer 1 (passes tc-1 because b1=zeros(4), caught by tc-3!)
          [
            'import numpy as np',
            'def two_stage_affine(X, W1, b1, W2, b2):',
            '    X, W1, b1 = np.asarray(X, dtype=float), np.asarray(W1, dtype=float), np.asarray(b1, dtype=float)',
            '    W2, b2 = np.asarray(W2, dtype=float), np.asarray(b2, dtype=float)',
            '    if X.ndim != 2 or W1.ndim != 2 or W2.ndim != 2 or b1.ndim != 1 or b2.ndim != 1:',
            '        raise ValueError("ndim")',
            '    if X.shape[1] != W1.shape[1] or W1.shape[0] != b1.shape[0] or W1.shape[0] != W2.shape[1] or W2.shape[0] != b2.shape[0]:',
            '        raise ValueError("shape")',
            '    return (X @ W1.T) @ W2.T + b2',
          ].join('\n'),
        ],
        'ex-p03-05-coldstart-multiclass-bayes': [
          // Hardcoded tc-1 posterior after probability validation
          [
            'import numpy as np',
            'def bayes_multiclass_posterior(priors, likelihoods):',
            '    p, lk = np.asarray(priors, dtype=float), np.asarray(likelihoods, dtype=float)',
            '    if p.ndim != 1 or lk.ndim != 1 or p.size == 0 or p.shape != lk.shape:',
            '        raise ValueError("shape")',
            '    if np.any(p < 0) or np.any(lk < 0) or not np.isclose(np.sum(p), 1.0, atol=1e-6):',
            '        raise ValueError("prob")',
            '    if float(np.sum(p * lk)) <= 0.0:',
            '        raise ValueError("evidence")',
            '    return np.array([0.5, 0.3, 0.2])',
          ].join('\n'),
          // Subtle reversal bug: p[::-1] matches [0.5, 0.3, 0.2] on tc-1, caught by tc-3!
          [
            'import numpy as np',
            'def bayes_multiclass_posterior(priors, likelihoods):',
            '    p, lk = np.asarray(priors, dtype=float), np.asarray(likelihoods, dtype=float)',
            '    if p.ndim != 1 or lk.ndim != 1 or p.size == 0 or p.shape != lk.shape:',
            '        raise ValueError("shape")',
            '    if np.any(p < 0) or np.any(lk < 0) or not np.isclose(np.sum(p), 1.0, atol=1e-6):',
            '        raise ValueError("prob")',
            '    if float(np.sum(p * lk)) <= 0.0:',
            '        raise ValueError("evidence")',
            '    return p[::-1].copy()',
          ].join('\n'),
        ],
        'ex-p03-08-debug-gd-sign': [
          // Hardcoded minimizer 3.0 after lr guard
          [
            'import math',
            'def minimize_quadratic(w0: float, lr: float, steps: int) -> float:',
            '    if not math.isfinite(lr) or lr >= 1.0 or lr < 0.0:',
            '        raise ValueError("invalid lr")',
            '    return 3.0',
          ].join('\n'),
          // Subtle wrong derivative factor 4.0 * (w - 3.0) instead of 2.0 * (w - 3.0): converges to 3.0 at lr=0.2, steps=50 in tc-1!
          [
            'import math',
            'def minimize_quadratic(w0: float, lr: float, steps: int) -> float:',
            '    if not math.isfinite(lr) or lr >= 1.0 or lr < 0.0:',
            '        raise ValueError("invalid lr")',
            '    w = float(w0)',
            '    for _ in range(steps):',
            '        w = w - lr * 4.0 * (w - 3.0)',
            '        if not math.isfinite(w) or abs(w) > 1e12:',
            '            raise ValueError("diverged")',
            '    return w',
          ].join('\n'),
        ],
      };

      const batch: HarnessExecutionItem[] = [];
      for (const id of targetIds) {
        const ex = allExercises.find((item) => item.id === id);
        expect(ex, `Missing exercise ${id}`).toBeDefined();
        expect(ex!.testCases).toHaveLength(3);
        expect(ex!.testCases![2]?.id).toBe('tc-3');
        expect(ex!.testCases![2]?.visibility).toBe('HIDDEN');

        batch.push({
          label: `${id}::reference`,
          userCode: ex!.referenceSolution,
          testCases: ex!.testCases!,
        });
        batch.push({
          label: `${id}::starter`,
          userCode: ex!.starterCode ?? 'pass',
          testCases: ex!.testCases!,
        });
        (ex!.negativeMutants ?? []).forEach((mut, mIdx) => {
          batch.push({
            label: `${id}::jsonMutant::${mIdx}`,
            userCode: mut,
            testCases: ex!.testCases!,
          });
        });
        adversarialTc3OnlyMutants[id].forEach((mut, aIdx) => {
          batch.push({
            label: `${id}::advTc3Mutant::${aIdx}`,
            userCode: mut,
            testCases: ex!.testCases!,
          });
        });
      }

      const outputs = runHarnessBatch(batch);

      for (const id of targetIds) {
        const ex = allExercises.find((item) => item.id === id)!;

        // 1. Reference solution must pass 3/3 cleanly
        const refOut = outputs[`${id}::reference`]!;
        expect(refOut.runtimeError, `${id} reference runtimeError`).toBe('');
        expect(refOut.testResults.map((r) => r.passed), `${id} reference testResults`).toEqual([
          true,
          true,
          true,
        ]);

        // 2. Starter code must fail
        const starterOut = outputs[`${id}::starter`]!;
        const starterAllPass =
          starterOut.runtimeError === '' &&
          starterOut.testResults.length === 3 &&
          starterOut.testResults.every((r) => r.passed);
        expect(starterAllPass, `${id} starter unexpectedly passed`).toBe(false);

        // 3. All JSON negativeMutants must fail
        (ex.negativeMutants ?? []).forEach((_, mIdx) => {
          const mutOut = outputs[`${id}::jsonMutant::${mIdx}`]!;
          const mutAllPass =
            mutOut.runtimeError === '' &&
            mutOut.testResults.length === 3 &&
            mutOut.testResults.every((r) => r.passed);
          expect(mutAllPass, `${id} jsonMutant #${mIdx} survived`).toBe(false);
        });

        // 4. Adversarial tc-3-targeted mutants must pass tc-1 & tc-2 (proving non-redundancy) and FAIL tc-3
        adversarialTc3OnlyMutants[id].forEach((_, aIdx) => {
          const advOut = outputs[`${id}::advTc3Mutant::${aIdx}`]!;
          expect(advOut.runtimeError).toBe('');
          expect(
            advOut.testResults.map((r) => r.passed),
            `${id} advTc3Mutant #${aIdx} was not caught specifically by tc-3`,
          ).toEqual([true, true, false]);
        });
      }
    });
  });
});
