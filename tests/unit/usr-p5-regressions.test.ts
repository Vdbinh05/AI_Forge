import { describe, expect, it } from 'vitest';
import { summarizeLessonExerciseCounts } from '@/lib/assessments/mastery';
import {
  layoutMermaidFlowchart,
  parseMermaidFlowchart,
} from '@/lib/diagrams/mermaidFlowchart';
import { normalizeMarkdownTablesWithMath } from '@/lib/markdown/normalizeTables';

describe('USR-P5 Regressions — Table Math Pipes, Mode Counters, and Mermaid SVG Flowchart', () => {
  describe('normalizeMarkdownTablesWithMath (USR-P5-01 & M2-SYS-01)', () => {
    it('escapes unescaped | inside $...$ and $$...$$ on GFM table rows (lesson-p07-08)', () => {
      const md = [
        '| Chỉ số | Công thức cho 1 truy vấn $q$ | Ý nghĩa thực tế | Bẫy triển khai phổ biến |',
        '|---|---|---|---|',
        '| **HitRate@K** | $\\mathbb{I}(|\\text{TopK} \\cap G_q| > 0)$ | Tỷ lệ câu hỏi có **ít nhất 1** đáp án đúng | Báo cáo nhầm thành `Recall@K` khi $|G_q| > 1$ |',
        '| **Recall@K** | $\\frac{|\\text{TopK} \\cap G_q|}{|G_q|}$ | Tỷ lệ thu hồi trên tổng $|G_q|$ | Không khử trùng ID |',
        '| **Display** | $$\\lvert x \\rvert + |y|$$ | Ví dụ display math | Không vỡ cột |',
      ].join('\n');

      const out = normalizeMarkdownTablesWithMath(md);
      const rows = out.split('\n');

      expect(rows[2]).toContain('$\\mathbb{I}(\\vert \\text{TopK} \\cap G_q\\vert  > 0)$');
      expect(rows[2]).toContain('$\\vert G_q\\vert  > 1$');
      expect(rows[3]).toContain('$\\frac{\\vert \\text{TopK} \\cap G_q\\vert }{\\vert G_q\\vert }$');
      expect(rows[4]).toContain('$$\\lvert x \\rvert + \\vert y\\vert $$');
    });

    it('escapes unescaped | inside inline code spans on GFM table rows (lesson-eng-05)', () => {
      const md = [
        '| Cấu trúc | Ký hiệu | Cách dịch |',
        '|---|---|---|',
        '| `A given B` | $P(A \\mid B)$ | Điều kiện đứng bên phải (`|`). |',
        '| `A or B` | ``x | y`` | Dấu hai gạch trong double backticks |',
      ].join('\n');

      const out = normalizeMarkdownTablesWithMath(md);
      const rows = out.split('\n');
      expect(rows[2]).toContain('(`\\|`)');
      expect(rows[3]).toContain('``x \\| y``');
    });

    it('leaves fenced code blocks and negative currency/hex/backslash-escaped cases untouched', () => {
      const md = [
        '```markdown',
        '| Model | $\\mathbb{I}(|A| > 0)$ | `|` |',
        '```',
        '~~~text',
        '| $10 | $a$ | `|` |',
        '~~~',
        '| Model | $22,500 | $0x5 |',
        '| $10/mo | $20/mo |',
        '| $10 | $a$ |',
        '| A | \\`|\\` |',
      ].join('\n');

      expect(normalizeMarkdownTablesWithMath(md)).toBe(md);
    });
  });

  describe('summarizeLessonExerciseCounts (USR-P5-02)', () => {
    const coreIds = [
      'ex-p01-04-zip-enumerate',
      'ex-p01-04-predict-range',
      'ex-p01-04-coldstart-early-stop',
    ];
    const variantIds = ['ex-p01-04-variant-predict-zip'];

    it('keeps coreIndependentCount <= coreTotal when variants are solved and tracks variantIndependentCount separately', () => {
      // Solved 2/3 core + 1 variant (never renders "Độc lập: 3/3" on core when only 2 core solved)
      const partialCorePlusVariant = summarizeLessonExerciseCounts(coreIds, variantIds, {
        passedExerciseIds: [
          'ex-p01-04-predict-range',
          'ex-p01-04-coldstart-early-stop',
          'ex-p01-04-variant-predict-zip',
        ],
        independentSolveExerciseIds: [
          'ex-p01-04-predict-range',
          'ex-p01-04-coldstart-early-stop',
          'ex-p01-04-variant-predict-zip',
        ],
      });
      expect(partialCorePlusVariant).toEqual({
        coreTotal: 3,
        corePassedCount: 2,
        coreIndependentCount: 2,
        variantTotal: 1,
        variantPassedCount: 1,
        variantIndependentCount: 1,
      });

      // Solved all 3/3 core + 1 variant (never renders "Độc lập: 4/3")
      const fullCorePlusVariant = summarizeLessonExerciseCounts(coreIds, variantIds, {
        passedExerciseIds: [...coreIds, ...variantIds],
        independentSolveExerciseIds: [...coreIds, ...variantIds],
      });
      expect(fullCorePlusVariant.coreIndependentCount).toBe(3);
      expect(fullCorePlusVariant.coreIndependentCount).toBeLessThanOrEqual(
        fullCorePlusVariant.coreTotal,
      );
      expect(fullCorePlusVariant.variantIndependentCount).toBe(1);
    });
  });

  describe('parseMermaidFlowchart & layoutMermaidFlowchart (USR-P5-03)', () => {
    it('parses and lays out flowchart LR/TD, graph LR/RL, subgraphs, direction, style, edge styles, and <br/> labels', () => {
      const sourceLR = `flowchart LR
    subgraph SG1["Attention Block"]
      direction TB
      Q["Query Q<br/>(T_q, d_k)"] -->|"swapaxes(-2, -1)"| MM["MatMul Q @ K^T"]
      K["Key K"] -.->|optional| MM
      MM <--> SM((Softmax))
    end
    style Q fill:#fff`;

      const gLR = parseMermaidFlowchart(sourceLR);
      expect(gLR).not.toBeNull();
      expect(gLR!.direction).toBe('LR');
      expect(gLR!.nodes.size).toBe(4);
      expect(gLR!.subgraphs).toHaveLength(1);
      expect(gLR!.subgraphs[0]!.direction).toBe('TB');
      expect(gLR!.edges).toEqual([
        expect.objectContaining({
          from: 'Q',
          to: 'MM',
          label: 'swapaxes(-2, -1)',
          style: 'solid',
        }),
        expect.objectContaining({
          from: 'K',
          to: 'MM',
          label: 'optional',
          style: 'dashed',
        }),
        expect.objectContaining({
          from: 'MM',
          to: 'SM',
          style: 'solid',
          bidirectional: true,
        }),
      ]);

      const layoutLR = layoutMermaidFlowchart(gLR!);
      expect(layoutLR.width).toBeGreaterThan(240);
      expect(layoutLR.height).toBeGreaterThan(120);
      expect(layoutLR.subgraphs).toHaveLength(1);
      const qNode = layoutLR.nodes.find((n) => n.id === 'Q')!;
      expect(qNode.lines).toEqual(['Query Q', '(T_q, d_k)']);

      const gTD = parseMermaidFlowchart('flowchart TD\nA[Input] --> B[Output]');
      expect(gTD?.direction).toBe('TD');
      const layoutTD = layoutMermaidFlowchart(gTD!);
      const aTD = layoutTD.nodes.find((n) => n.id === 'A')!;
      const bTD = layoutTD.nodes.find((n) => n.id === 'B')!;
      expect(bTD.y).toBeGreaterThan(aTD.y);

      const gGraphLR = parseMermaidFlowchart('graph LR\nX[Start] --> Y[End]');
      expect(gGraphLR?.direction).toBe('LR');

      const gRL = parseMermaidFlowchart('graph RL\nFirst[First] --> Second[Second]');
      expect(gRL?.direction).toBe('RL');
      const layoutRL = layoutMermaidFlowchart(gRL!);
      const firstRL = layoutRL.nodes.find((n) => n.id === 'First')!;
      const secondRL = layoutRL.nodes.find((n) => n.id === 'Second')!;
      expect(firstRL.x).toBeGreaterThan(secondRL.x);
    });

    it('returns null for unsupported Mermaid diagram types such as sequenceDiagram', () => {
      const seq = `sequenceDiagram
    Alice->>Bob: Hello Bob
    Bob-->>Alice: Hi Alice`;
      expect(parseMermaidFlowchart(seq)).toBeNull();
      expect(parseMermaidFlowchart('')).toBeNull();
    });
  });
});
