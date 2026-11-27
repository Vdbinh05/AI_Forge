import { describe, expect, it } from 'vitest';
import {
  LAB_CATALOG,
  LAB_HONEST_DISCLOSURE,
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

describe('Interactive AI Labs Catalog & 15 Analytical Math Engines', () => {
  it('exposes all 15 labs with disclosures, learning guides, and balanced followUpQuestions', () => {
    expect(LAB_CATALOG).toHaveLength(15);
    const idxCounts: Record<number, number> = { 0: 0, 1: 0, 2: 0, 3: 0 };
    for (const lab of LAB_CATALOG) {
      expect(lab.objectiveVi.length).toBeGreaterThan(10);
      expect(lab.parameterGuideVi.length).toBeGreaterThan(10);
      expect(lab.guidedExperimentVi.length).toBeGreaterThan(10);
      expect(lab.disclosureVi).toBe(LAB_HONEST_DISCLOSURE);
      expect(lab.linkedLessonId).toMatch(/^lesson-/);
      expect(lab.followUpQuestion.optionsVi.length).toBeGreaterThanOrEqual(4);
      expect(lab.followUpQuestion.correctIndex).toBeGreaterThanOrEqual(0);
      expect(lab.followUpQuestion.correctIndex).toBeLessThan(lab.followUpQuestion.optionsVi.length);
      idxCounts[lab.followUpQuestion.correctIndex] =
        (idxCounts[lab.followUpQuestion.correctIndex] ?? 0) + 1;
    }
    expect(Math.max(...Object.values(idxCounts)) / LAB_CATALOG.length).toBeLessThanOrEqual(0.4);
  });

  it('Lab 1-3: verifies vector metrics, matrix multiplication shape guards, and MSE regression', () => {
    const v = computeVectorMetrics([3, 4], [4, 3]);
    expect(v.sum).toEqual([7, 7]);
    expect(v.dot).toBe(24);
    expect(v.normA).toBe(5);
    expect(v.normB).toBe(5);
    expect(v.cosine).toBeCloseTo(0.96, 6);
    expect(computeVectorMetrics([1, 0], [0, 1]).cosine).toBe(0);
    expect(computeVectorMetrics([0, 0], [2, 3]).cosine).toBe(0);
    expect(() => computeVectorMetrics([1, 2], [1])).toThrow();

    const mmOk = multiplyMatrices(
      [
        [1, 2, 3],
        [4, 5, 6],
      ],
      [
        [7, 8],
        [9, 10],
        [11, 12],
      ],
    );
    expect(mmOk.valid).toBe(true);
    if (mmOk.valid) {
      expect(mmOk.shape).toEqual([2, 2]);
      expect(mmOk.result).toEqual([
        [58, 64],
        [139, 154],
      ]);
    }
    const mmBad = multiplyMatrices([[1, 2]], [[1], [2], [3]]);
    expect(mmBad.valid).toBe(false);

    const exactReg = evaluateLinearRegression(
      [
        { x: 0, y: 1 },
        { x: 1, y: 3 },
        { x: 2, y: 5 },
      ],
      2,
      1,
    );
    expect(exactReg.mse).toBeCloseTo(0, 8);
    const zeroReg = evaluateLinearRegression(
      [
        { x: 1, y: 3 },
        { x: 2, y: 5 },
      ],
      0,
      0,
    );
    expect(zeroReg.mse).toBeCloseTo(17, 8);
  });

  it('Lab 4-6: verifies GD divergence, sigmoid decision boundary, and real Ridge polynomial regression', () => {
    const gdOk = simulateGradientDescent({ startX: 0, targetX: 3, learningRate: 0.2, steps: 10 });
    expect(gdOk.diverged).toBe(false);
    expect(gdOk.trace[1]?.x).toBeCloseTo(1.2, 6);
    expect(gdOk.trace[gdOk.trace.length - 1]!.loss).toBeLessThan(0.01);

    const gdDiv = simulateGradientDescent({ startX: 0, targetX: 3, learningRate: 1.2, steps: 6 });
    expect(gdDiv.diverged).toBe(true);

    const onBoundary = evaluateDecisionBoundary([{ x1: 2, x2: 1, label: 1 }], 1, 2, -4);
    expect(onBoundary.evaluated[0]?.prob).toBeCloseTo(0.5, 6);
    const sep = evaluateDecisionBoundary(
      [
        { x1: 0, x2: 0, label: 0 },
        { x1: 4, x2: 4, label: 1 },
      ],
      1,
      1,
      -4,
    );
    expect(sep.accuracy).toBe(1);

    // Lab 6: Real Normal-Equation Ridge Polynomial Regression (not lookup table)
    const underfit = evaluatePolynomialFit(1, 0);
    const overfit = evaluatePolynomialFit(7, 0);
    const regularized = evaluatePolynomialFit(7, 0.25);
    expect(underfit.weights).toHaveLength(2);
    expect(underfit.regime).toContain('Underfitting');
    expect(overfit.weights).toHaveLength(8);
    expect(overfit.trainMse).toBeLessThan(underfit.trainMse);
    expect(overfit.valMse).toBeGreaterThan(overfit.trainMse);
    expect(overfit.regime).toContain('Overfitting');
    const normSq = (ws: number[]) => ws.slice(1).reduce((acc, w) => acc + w * w, 0);
    expect(normSq(regularized.weights)).toBeLessThan(normSq(overfit.weights));
    expect(regularized.valMse).toBeLessThan(overfit.valMse);
  });

  it('Lab 7-10: verifies 2-layer NN ReLU/BCE, RGB ImageNet normalization, Conv2D padding/stride, and Pooling', () => {
    const nn = computeTwoLayerForward([-2, 0.5], [[1, -0.5], [-1, 2]], [0.8, 1.2], 1);
    expect(nn.z1).toBe(-2.25);
    expect(nn.h1).toBe(0);
    expect(nn.h2).toBe(3);
    expect(nn.logit).toBeCloseTo(3.6, 6);
    expect(nn.prob).toBeCloseTo(1 / (1 + Math.exp(-3.6)), 6);
    expect(nn.bceLoss).toBeCloseTo(-Math.log(nn.prob), 6);

    const red = normalizeRgbPixel(255, 0, 0);
    expect(red.scaled).toEqual([1, 0, 0]);
    expect(red.normalized[0]).toBeCloseTo((1 - 0.485) / 0.229, 3);
    expect(red.normalized[1]).toBeCloseTo((0 - 0.456) / 0.224, 3);

    const img5 = [
      [10, 10, 90, 90, 90],
      [10, 10, 90, 90, 90],
      [10, 10, 90, 90, 90],
      [10, 10, 90, 90, 90],
      [10, 10, 90, 90, 90],
    ];
    const edgeK = [
      [-1, 0, 1],
      [-2, 0, 2],
      [-1, 0, 1],
    ];
    const convValid = convolve2DValid(img5, edgeK, 0, 1);
    expect(convValid.length).toBe(3);
    expect(convValid[0]?.length).toBe(3);
    expect(convValid[1]?.[0]).toBe(320);

    const convSamePad = convolve2DValid(img5, edgeK, 1, 1);
    expect(convSamePad.length).toBe(5);
    expect(convSamePad[0]?.length).toBe(5);

    const convStride2 = convolve2DValid(img5, edgeK, 1, 2);
    expect(convStride2.length).toBe(3);
    expect(convStride2[0]?.length).toBe(3);
    expect(convolve2DValid([[1, 2]], edgeK, 0, 1)).toEqual([]);

    const mat4 = [
      [1, 5, 2, 0],
      [3, 9, 4, 2],
      [2, 1, 8, 6],
      [0, 4, 1, 3],
    ];
    expect(pool2D(mat4, 'max')).toEqual([
      [9, 4],
      [4, 8],
    ]);
    expect(pool2D(mat4, 'avg')).toEqual([
      [4.5, 2],
      [1.75, 4.5],
    ]);
  });

  it('Lab 11-15: verifies CM metrics, Top-K vector search, SDPA softmax, RAG chunking, and Box IoU/Dice', () => {
    const cm = computeClassificationMetrics(
      [
        { prob: 0.9, label: 1 },
        { prob: 0.7, label: 0 },
        { prob: 0.3, label: 1 },
        { prob: 0.1, label: 0 },
      ],
      0.5,
    );
    expect(cm.tp).toBe(1);
    expect(cm.fp).toBe(1);
    expect(cm.fn).toBe(1);
    expect(cm.tn).toBe(1);
    expect(cm.precision).toBeCloseTo(0.5, 6);
    expect(cm.recall).toBeCloseTo(0.5, 6);
    expect(cm.f1).toBeCloseTo(0.5, 6);

    const ranked = rankVectorSearch(
      [1, 0],
      [
        { id: 'c1', labelVi: 'A', vector: [0.6, 0.8] },
        { id: 'c2', labelVi: 'B', vector: [1, 0] },
        { id: 'c3', labelVi: 'C', vector: [0, 1] },
      ],
      2,
    );
    expect(ranked.map((r) => r.id)).toEqual(['c2', 'c1']);

    const attn = computeScaledDotProductAttention(
      [
        [1, 0],
        [0, 1],
      ],
      [
        [1, 0],
        [0, 1],
      ],
      [
        [10, 0],
        [0, 20],
      ],
    );
    for (const row of attn.weights) {
      expect(row.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 3);
    }
    expect(attn.weights[0]?.[0] ?? 0).toBeGreaterThan(attn.weights[0]?.[1] ?? 1);

    const rag = simulateRagChunking('a b c d e f g h', 4, 2);
    expect(rag.chunks).toEqual(['a b c d', 'c d e f', 'e f g h']);
    expect(simulateRagChunking('   ', 4, 1).chunks).toEqual([]);

    const gt = buildBoxMask(6, 6, 1, 1, 3, 3);
    const exact = computeSegmentationOverlap(buildBoxMask(6, 6, 1, 1, 3, 3), gt);
    expect(exact.iou).toBe(1);
    expect(exact.dice).toBe(1);

    const shifted = computeSegmentationOverlap(buildBoxMask(6, 6, 2, 1, 3, 3), gt);
    expect(shifted.intersection).toBe(6);
    expect(shifted.union).toBe(12);
    expect(shifted.iou).toBeCloseTo(0.5, 6);
    expect(shifted.dice).toBeCloseTo(2 / 3, 6);
    expect(shifted.dice).toBeCloseTo((2 * shifted.iou) / (1 + shifted.iou), 6);

    const disjoint = computeSegmentationOverlap(buildBoxMask(6, 6, 4, 4, 2, 2), gt);
    expect(disjoint.iou).toBe(0);
    expect(disjoint.dice).toBe(0);
  });
});
