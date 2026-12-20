'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, BookOpen, CheckCircle2, Compass, Target, XCircle } from 'lucide-react';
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
  type LabCatalogItem,
} from '@/lib/labs/engines';
import { getLessonNode } from '@/lib/content/curriculum';
import { LabVisualizerSvg } from '@/components/LabVisualizerSvg';
import { MarkdownLesson } from '@/components/MarkdownLesson';

function formatCompactMatrix(mat: number[][]): string {
  return `[${mat.map((row) => `[${row.join(', ')}]`).join(', ')}]`;
}

export function LabDetailClient({ lab }: { lab: LabCatalogItem }) {
  // Interactive parameters across all 15 labs
  const [vecAx, setVecAx] = useState(3);
  const [vecAy, setVecAy] = useState(4);
  const [vecBx, setVecBx] = useState(4);
  const [vecBy, setVecBy] = useState(3);

  const [matColsA, setMatColsA] = useState(3);
  const [regW, setRegW] = useState(2);
  const [regB, setRegB] = useState(1);
  const [gdLr, setGdLr] = useState(0.2);

  const [polyDeg, setPolyDeg] = useState(2);
  const [polyLambda, setPolyLambda] = useState(0);

  const [dbW1, setDbW1] = useState(1.2);
  const [dbBias, setDbBias] = useState(-3);
  const [nnX1, setNnX1] = useState(1.5);

  const [rgbR, setRgbR] = useState(128);
  const [rgbG, setRgbG] = useState(64);
  const [rgbB, setRgbB] = useState(255);

  const [convKernelPreset, setConvKernelPreset] = useState<'edge' | 'blur' | 'sharpen'>('edge');
  const [convPadding, setConvPadding] = useState<0 | 1>(0);
  const [convStride, setConvStride] = useState<1 | 2>(1);

  const [poolMode, setPoolMode] = useState<'max' | 'avg'>('max');
  const [clfThreshold, setClfThreshold] = useState(0.5);

  const [searchQx, setSearchQx] = useState(0.85);
  const [searchQy, setSearchQy] = useState(0.25);
  const [topK, setTopK] = useState(2);

  const [attnScale, setAttnScale] = useState(1.5);
  const [attnDk, setAttnDk] = useState<2 | 4 | 8 | 16>(8);
  const [useSqrtDk, setUseSqrtDk] = useState(true);
  const [chunkSize, setChunkSize] = useState(6);
  const [chunkOverlap, setChunkOverlap] = useState(2);

  const [predX, setPredX] = useState(2);
  const [predY, setPredY] = useState(1);
  const [predW, setPredW] = useState(3);
  const [predH, setPredH] = useState(3);

  // Follow-up quiz state per lab (cleanly reset via key={lab.id} from Server Component)
  const [followChoice, setFollowChoice] = useState<number | null>(null);
  const [followChecked, setFollowChecked] = useState(false);

  const linkedLesson = getLessonNode(lab.linkedLessonId);

  const renderSimulator = () => {
    switch (lab.id) {
      case 'lab-01-vector-cosine': {
        const res = computeVectorMetrics([vecAx, vecAy], [vecBx, vecBy]);
        return (
          <div className="space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <label className="text-xs font-medium space-y-1">
                <span className="flex justify-between font-mono tabular-nums">
                  <span>Vector A.x</span>
                  <strong>{vecAx} đơn vị</strong>
                </span>
                <input type="range" min={-5} max={5} value={vecAx} onChange={(e) => setVecAx(Number(e.target.value))} className="w-full" />
              </label>
              <label className="text-xs font-medium space-y-1">
                <span className="flex justify-between font-mono tabular-nums">
                  <span>Vector A.y</span>
                  <strong>{vecAy} đơn vị</strong>
                </span>
                <input type="range" min={-5} max={5} value={vecAy} onChange={(e) => setVecAy(Number(e.target.value))} className="w-full" />
              </label>
              <label className="text-xs font-medium space-y-1">
                <span className="flex justify-between font-mono tabular-nums">
                  <span>Vector B.x</span>
                  <strong>{vecBx} đơn vị</strong>
                </span>
                <input type="range" min={-5} max={5} value={vecBx} onChange={(e) => setVecBx(Number(e.target.value))} className="w-full" />
              </label>
              <label className="text-xs font-medium space-y-1">
                <span className="flex justify-between font-mono tabular-nums">
                  <span>Vector B.y</span>
                  <strong>{vecBy} đơn vị</strong>
                </span>
                <input type="range" min={-5} max={5} value={vecBy} onChange={(e) => setVecBy(Number(e.target.value))} className="w-full" />
              </label>
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-center">
              <LabVisualizerSvg
                data={{
                  kind: 'vector',
                  ax: vecAx,
                  ay: vecAy,
                  bx: vecBx,
                  by: vecBy,
                  sum: [res.sum[0] ?? 0, res.sum[1] ?? 0],
                  cosine: res.cosine,
                }}
              />
              <div className="surface-subtle p-4 font-mono text-sm space-y-1.5 tabular-nums">
                <div>A + B = [{res.sum.join(', ')}]</div>
                <div>Dot Product (A · B) = {res.dot}</div>
                <div>||A|| = {res.normA.toFixed(4)} · ||B|| = {res.normB.toFixed(4)}</div>
                <div>
                  Cosine Similarity = <strong>{res.cosine.toFixed(4)}</strong>
                </div>
              </div>
            </div>
          </div>
        );
      }
      case 'lab-02-matrix-mult': {
        const a = Array.from({ length: 2 }, () => Array.from({ length: matColsA }, (_, c) => c + 1));
        const b = [
          [1, 0],
          [0, 2],
          [1, 1],
        ];
        const out = multiplyMatrices(a, b);
        return (
          <div className="space-y-4">
            <label className="block text-xs font-medium max-w-md space-y-1">
              <span>Số cột ma trận A (shape 2 × {matColsA}) nhân với B (shape 3 × 2)</span>
              <input type="range" min={2} max={4} value={matColsA} onChange={(e) => setMatColsA(Number(e.target.value))} className="w-full" />
            </label>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-center">
              <LabVisualizerSvg
                data={{
                  kind: 'matrix',
                  rowsA: 2,
                  colsA: matColsA,
                  rowsB: 3,
                  colsB: 2,
                  valid: out.valid,
                  result: out.valid ? out.result : null,
                }}
              />
              <div className="surface-subtle p-4 font-mono text-sm break-words">
                {out.valid ? (
                  <div>
                    Hợp lệ! Shape kết quả: ({out.shape.join(' x ')}), giá trị:{' '}
                    {formatCompactMatrix(out.result)}
                  </div>
                ) : (
                  <div style={{ color: 'var(--danger)' }}>{out.errorVi}</div>
                )}
              </div>
            </div>
          </div>
        );
      }
      case 'lab-03-linear-regression': {
        const pts = [{ x: 1, y: 3 }, { x: 2, y: 5 }, { x: 3, y: 7 }, { x: 4, y: 9 }];
        const res = evaluateLinearRegression(pts, regW, regB);
        return (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="text-xs font-medium space-y-1">
                <span className="font-mono tabular-nums">Hệ số góc w = {regW}</span>
                <input type="range" min={0} max={4} step={0.5} value={regW} onChange={(e) => setRegW(Number(e.target.value))} className="w-full" />
              </label>
              <label className="text-xs font-medium space-y-1">
                <span className="font-mono tabular-nums">Hệ số chệch bias b = {regB}</span>
                <input type="range" min={-2} max={4} step={0.5} value={regB} onChange={(e) => setRegB(Number(e.target.value))} className="w-full" />
              </label>
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-center">
              <LabVisualizerSvg
                data={{
                  kind: 'regression',
                  predictions: res.predictions,
                  w: regW,
                  b: regB,
                  mse: res.mse,
                }}
              />
              <div className="surface-subtle p-4 font-mono text-sm tabular-nums space-y-1">
                <div>MSE Loss = <strong>{res.mse.toFixed(4)}</strong></div>
                <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  (Mục tiêu tối ưu w=2, b=1 → MSE=0)
                </div>
              </div>
            </div>
          </div>
        );
      }
      case 'lab-04-gradient-descent': {
        const sim = simulateGradientDescent({ startX: 8, targetX: 3, learningRate: gdLr, steps: 6 });
        const statusColor = sim.diverged
          ? 'var(--danger)'
          : sim.oscillating
            ? 'var(--warning)'
            : 'var(--success)';
        const statusMsg = sim.diverged
          ? 'Cảnh báo: Loss đang phân kỳ do learning rate quá lớn!'
          : sim.oscillating
            ? 'Dao động biên không tắt (η = 1.0): x nhảy đối xứng 8 ↔ -2 quanh x = 3, Loss giữ nguyên 25.0000 — không hội tụ!'
            : 'Đang hội tụ về cực tiểu x = 3.';
        return (
          <div className="space-y-4">
            <label className="block text-xs font-medium space-y-1">
              <span className="font-mono tabular-nums">
                Tốc độ học Learning rate η = {gdLr.toFixed(2)} (η = 1.00 dao động biên; &gt;= 1.05 phân kỳ)
              </span>
              <input type="range" min={0.05} max={1.2} step={0.05} value={gdLr} onChange={(e) => setGdLr(Number(e.target.value))} className="w-full" />
            </label>
            <div className="text-xs font-semibold" style={{ color: statusColor }}>
              {statusMsg}
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
              <LabVisualizerSvg
                data={{
                  kind: 'gd',
                  trace: sim.trace,
                  targetX: 3,
                  diverged: sim.diverged,
                  oscillating: sim.oscillating,
                }}
              />
              <div className="table-scroll-container">
                <table className="w-full text-xs font-mono border-collapse">
                  <thead>
                    <tr style={{ backgroundColor: 'var(--bg-subtle)' }}>
                      <th className="p-2 text-left">Step</th>
                      <th className="p-2 text-left">x</th>
                      <th className="p-2 text-left">Loss</th>
                      <th className="p-2 text-left">Gradient</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sim.trace.map((row) => (
                      <tr key={row.step} className="border-t" style={{ borderColor: 'var(--border-hairline)' }}>
                        <td className="p-2">{row.step}</td>
                        <td className="p-2">{row.x.toFixed(4)}</td>
                        <td className="p-2">{row.loss.toFixed(4)}</td>
                        <td className="p-2">{row.grad.toFixed(4)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        );
      }
      case 'lab-05-decision-boundary': {
        const samples: Array<{ x1: number; x2: number; label: 0 | 1 }> = [
          { x1: 1, x2: 1, label: 0 },
          { x1: 1.5, x2: 1.2, label: 0 },
          { x1: 3.5, x2: 3.2, label: 1 },
          { x1: 4, x2: 3.8, label: 1 },
        ];
        const res = evaluateDecisionBoundary(samples, dbW1, 0.5, dbBias);
        return (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="text-xs font-medium">w1 = {dbW1}<input type="range" min={-2} max={3} step={0.2} value={dbW1} onChange={(e) => setDbW1(Number(e.target.value))} className="w-full" /></label>
              <label className="text-xs font-medium">bias = {dbBias}<input type="range" min={-6} max={2} step={0.5} value={dbBias} onChange={(e) => setDbBias(Number(e.target.value))} className="w-full" /></label>
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-center">
              <LabVisualizerSvg
                data={{
                  kind: 'boundary',
                  evaluated: res.evaluated,
                  w1: dbW1,
                  w2: 0.5,
                  bias: dbBias,
                }}
              />
              <div className="surface-subtle p-4 font-mono text-sm">
                Accuracy: {Math.round(res.accuracy * 100)}% ({res.evaluated.filter((e) => e.correct).length}/{samples.length} điểm đúng)
              </div>
            </div>
          </div>
        );
      }
      case 'lab-06-poly-overfitting': {
        const res = evaluatePolynomialFit(polyDeg, polyLambda);
        return (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block text-xs font-medium">
                Bậc đa thức (Degree) = {res.degree}
                <input type="range" min={1} max={8} value={polyDeg} onChange={(e) => setPolyDeg(Number(e.target.value))} className="w-full" />
              </label>
              <label className="block text-xs font-medium">
                Ridge L2 λ = {polyLambda.toFixed(3)}
                <input type="range" min={0} max={0.5} step={0.025} value={polyLambda} onChange={(e) => setPolyLambda(Number(e.target.value))} className="w-full" />
              </label>
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-center">
              <LabVisualizerSvg
                data={{
                  kind: 'poly',
                  trainPoints: res.trainPoints,
                  valPoints: res.valPoints,
                  curvePoints: res.curvePoints,
                  trainMse: res.trainMse,
                  valMse: res.valMse,
                }}
              />
              <div className="surface-subtle p-4 font-mono text-xs space-y-1.5 tabular-nums break-words">
                <div className="text-sm">Trạng thái: <strong>{res.regime}</strong></div>
                <div>Train MSE: {res.trainMse.toFixed(4)} · Validation MSE: {res.valMse.toFixed(4)}</div>
                <div style={{ color: 'var(--text-muted)' }}>
                  Hệ số w: [{res.weights.map((w) => w.toFixed(2)).join(', ')}]
                </div>
              </div>
            </div>
          </div>
        );
      }
      case 'lab-07-nn-forward': {
        const res = computeTwoLayerForward([nnX1, 0.5], [[1, -0.5], [-1, 2]], [0.8, 1.2], 1);
        return (
          <div className="space-y-4">
            <label className="block text-xs font-medium">Đầu vào x1 = {nnX1}<input type="range" min={-2} max={3} step={0.5} value={nnX1} onChange={(e) => setNnX1(Number(e.target.value))} className="w-full" /></label>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-center">
              <LabVisualizerSvg
                data={{
                  kind: 'nn',
                  x1: nnX1,
                  x2: 0.5,
                  h1: res.h1,
                  h2: res.h2,
                  prob: res.prob,
                  bceLoss: res.bceLoss,
                }}
              />
              <div className="surface-subtle p-4 font-mono text-sm space-y-1 tabular-nums">
                <div>Hidden ReLU: h1={res.h1.toFixed(3)}, h2={res.h2.toFixed(3)}</div>
                <div>Logit: {res.logit.toFixed(3)} → Sigmoid P(y=1) = {res.prob.toFixed(4)}</div>
                <div>Binary Cross-Entropy Loss (label=1): {res.bceLoss.toFixed(4)}</div>
              </div>
            </div>
          </div>
        );
      }
      case 'lab-08-rgb-tensor': {
        const res = normalizeRgbPixel(rgbR, rgbG, rgbB);
        return (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <label className="block text-xs font-medium">Kênh Đỏ (R) = {rgbR} / 255<input type="range" min={0} max={255} value={rgbR} onChange={(e) => setRgbR(Number(e.target.value))} className="w-full" /></label>
              <label className="block text-xs font-medium">Kênh Lục (G) = {rgbG} / 255<input type="range" min={0} max={255} value={rgbG} onChange={(e) => setRgbG(Number(e.target.value))} className="w-full" /></label>
              <label className="block text-xs font-medium">Kênh Lam (B) = {rgbB} / 255<input type="range" min={0} max={255} value={rgbB} onChange={(e) => setRgbB(Number(e.target.value))} className="w-full" /></label>
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-center">
              <LabVisualizerSvg
                data={{
                  kind: 'rgb',
                  r: rgbR,
                  g: rgbG,
                  b: rgbB,
                  scaled: res.scaled,
                  normalized: res.normalized,
                }}
              />
              <div className="surface-subtle p-4 font-mono text-sm space-y-1 tabular-nums">
                <div>Pixel [0..255]: [{rgbR}, {rgbG}, {rgbB}]</div>
                <div>Tensor [0..1]: [{res.scaled.join(', ')}]</div>
                <div>ImageNet Normalized: [{res.normalized.join(', ')}]</div>
              </div>
            </div>
          </div>
        );
      }
      case 'lab-09-conv2d': {
        const image = [
          [10, 10, 10, 90, 90],
          [10, 10, 10, 90, 90],
          [10, 10, 10, 90, 90],
          [10, 10, 10, 90, 90],
          [10, 10, 10, 90, 90],
        ];
        const kernels = {
          edge: [[-1, 0, 1], [-2, 0, 2], [-1, 0, 1]],
          blur: [[1 / 9, 1 / 9, 1 / 9], [1 / 9, 1 / 9, 1 / 9], [1 / 9, 1 / 9, 1 / 9]],
          sharpen: [[0, -1, 0], [-1, 5, -1], [0, -1, 0]],
        };
        const out = convolve2DValid(image, kernels[convKernelPreset], convPadding, convStride);
        return (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              {(['edge', 'blur', 'sharpen'] as const).map((k) => (
                <button
                  key={k}
                  type="button"
                  aria-pressed={convKernelPreset === k}
                  className={convKernelPreset === k ? 'btn-primary text-xs' : 'btn-secondary text-xs'}
                  onClick={() => setConvKernelPreset(k)}
                >
                  Kernel: {k}
                </button>
              ))}
              <button
                type="button"
                aria-pressed={convPadding === 1}
                className={convPadding === 1 ? 'btn-primary text-xs' : 'btn-secondary text-xs'}
                onClick={() => setConvPadding(convPadding === 0 ? 1 : 0)}
              >
                Padding: {convPadding}
              </button>
              <button
                type="button"
                aria-pressed={convStride === 2}
                className={convStride === 2 ? 'btn-primary text-xs' : 'btn-secondary text-xs'}
                onClick={() => setConvStride(convStride === 1 ? 2 : 1)}
              >
                Stride: {convStride}
              </button>
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-center">
              <LabVisualizerSvg
                data={{
                  kind: 'conv2d',
                  image,
                  output: out,
                  padding: convPadding,
                  stride: convStride,
                }}
              />
              <pre className="surface-subtle p-4 font-mono text-xs overflow-x-auto whitespace-pre-wrap break-words m-0">
                Output Feature Map ({out.length}x{out[0]?.length ?? 0}):{'\n'}
                {formatCompactMatrix(out)}
              </pre>
            </div>
          </div>
        );
      }
      case 'lab-10-pooling': {
        const fmap = [
          [1, 5, 2, 0],
          [3, 9, 4, 2],
          [0, 2, 8, 6],
          [4, 1, 3, 7],
        ];
        const out = pool2D(fmap, poolMode);
        return (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                aria-pressed={poolMode === 'max'}
                className={poolMode === 'max' ? 'btn-primary text-xs' : 'btn-secondary text-xs'}
                onClick={() => setPoolMode('max')}
              >
                MaxPool 2x2
              </button>
              <button
                type="button"
                aria-pressed={poolMode === 'avg'}
                className={poolMode === 'avg' ? 'btn-primary text-xs' : 'btn-secondary text-xs'}
                onClick={() => setPoolMode('avg')}
              >
                AvgPool 2x2
              </button>
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-center">
              <LabVisualizerSvg
                data={{
                  kind: 'pooling',
                  input: fmap,
                  output: out,
                  mode: poolMode,
                }}
              />
              <div className="surface-subtle p-4 font-mono text-sm break-words">
                {poolMode.toUpperCase()} Pooling (4x4 → 2x2): {formatCompactMatrix(out)}
              </div>
            </div>
          </div>
        );
      }
      case 'lab-11-confusion-matrix': {
        const scores: Array<{ prob: number; label: 0 | 1 }> = [
          { prob: 0.92, label: 1 },
          { prob: 0.78, label: 1 },
          { prob: 0.61, label: 0 },
          { prob: 0.44, label: 1 },
          { prob: 0.25, label: 0 },
          { prob: 0.12, label: 0 },
        ];
        const m = computeClassificationMetrics(scores, clfThreshold);
        return (
          <div className="space-y-4">
            <label className="block text-xs font-medium">Ngưỡng quyết định (Threshold) = {clfThreshold.toFixed(2)}<input type="range" min={0.1} max={0.95} step={0.05} value={clfThreshold} onChange={(e) => setClfThreshold(Number(e.target.value))} className="w-full" /></label>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-center">
              <LabVisualizerSvg
                data={{
                  kind: 'confusion',
                  tp: m.tp,
                  fp: m.fp,
                  tn: m.tn,
                  fn: m.fn,
                  precision: m.precision,
                  recall: m.recall,
                  f1: m.f1,
                }}
              />
              <div className="surface-subtle p-4 font-mono text-sm space-y-1 tabular-nums">
                <div>TP={m.tp} · FP={m.fp} · TN={m.tn} · FN={m.fn}</div>
                <div>Accuracy={m.accuracy.toFixed(3)} · Precision={m.precision.toFixed(3)} · Recall={m.recall.toFixed(3)} · F1={m.f1.toFixed(3)}</div>
              </div>
            </div>
          </div>
        );
      }
      case 'lab-12-vector-search': {
        const corpus = [
          { id: 'img-cat', labelVi: 'Ảnh mèo trắng', vector: [0.9, 0.2] },
          { id: 'img-dog', labelVi: 'Ảnh chó corgi', vector: [0.75, 0.5] },
          { id: 'img-car', labelVi: 'Ảnh ô tô tải', vector: [0.15, 0.95] },
        ];
        const ranked = rankVectorSearch([searchQx, searchQy], corpus, topK);
        const topIds = new Set(ranked.map((r) => r.id));
        const visItems = corpus.map((c) => {
          const sim = computeVectorMetrics([searchQx, searchQy], c.vector).cosine;
          return {
            id: c.id,
            labelVi: c.labelVi,
            vec2d: [c.vector[0] ?? 0, c.vector[1] ?? 0] as [number, number],
            similarity: sim,
            isTopK: topIds.has(c.id),
          };
        });
        return (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <label className="block text-xs font-medium">Query X = {searchQx.toFixed(2)}<input type="range" min={0.05} max={1} step={0.05} value={searchQx} onChange={(e) => setSearchQx(Number(e.target.value))} className="w-full" /></label>
              <label className="block text-xs font-medium">Query Y = {searchQy.toFixed(2)}<input type="range" min={0.05} max={1} step={0.05} value={searchQy} onChange={(e) => setSearchQy(Number(e.target.value))} className="w-full" /></label>
              <label className="block text-xs font-medium">Top-K = {topK} mẫu<input type="range" min={1} max={3} value={topK} onChange={(e) => setTopK(Number(e.target.value))} className="w-full" /></label>
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-center">
              <LabVisualizerSvg
                data={{
                  kind: 'vecsearch',
                  query: [searchQx, searchQy],
                  items: visItems,
                }}
              />
              <div className="surface-subtle p-4 font-mono text-xs space-y-1">
                {ranked.map((r, i) => (
                  <div key={r.id}>#{i + 1} {r.labelVi} ({r.id}) — Cosine: {r.similarity.toFixed(4)}</div>
                ))}
              </div>
            </div>
          </div>
        );
      }
      case 'lab-13-attention': {
        const halfPairs = attnDk / 2;
        const repeatPair = (a: number, b: number) =>
          Array.from({ length: halfPairs }, () => [a, b]).flat();
        const Q = [repeatPair(attnScale, 0), repeatPair(0, attnScale)];
        const K = [repeatPair(1, 0), repeatPair(0, 1), repeatPair(0.5, 0.5)];
        const V = [[1, 0], [0, 1], [1, 1]];
        const res = computeScaledDotProductAttention(Q, K, V, useSqrtDk);
        const counterpart = computeScaledDotProductAttention(Q, K, V, !useSqrtDk);
        return (
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-center">
              <label htmlFor="lab13-query-scale" className="block text-xs font-medium">
                Cường độ Query = {attnScale.toFixed(1)}
                <input
                  id="lab13-query-scale"
                  type="range"
                  min={0.5}
                  max={4}
                  step={0.5}
                  value={attnScale}
                  onChange={(e) => setAttnScale(Number(e.target.value))}
                  className="w-full"
                />
              </label>
              <label htmlFor="lab13-dk-select" className="block text-xs font-medium">
                Số chiều khóa d_k = {attnDk} (√d_k = {Math.sqrt(attnDk).toFixed(2)})
                <select
                  id="lab13-dk-select"
                  value={attnDk}
                  onChange={(e) => setAttnDk(Number(e.target.value) as 2 | 4 | 8 | 16)}
                  className="w-full rounded border px-2 py-1 text-xs mt-1"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    borderColor: 'var(--border-strong)',
                    color: 'var(--text-primary)',
                  }}
                >
                  {([2, 4, 8, 16] as const).map((d) => (
                    <option key={d} value={d}>
                      d_k = {d}
                    </option>
                  ))}
                </select>
              </label>
              <div className="surface-subtle p-2.5 rounded border" style={{ borderColor: 'var(--border-hairline)' }}>
                <label htmlFor="lab13-sqrt-scale" className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                  <input
                    id="lab13-sqrt-scale"
                    type="checkbox"
                    checked={useSqrtDk}
                    onChange={(e) => setUseSqrtDk(e.target.checked)}
                  />
                  <span>Chia cho √d_k (Scaled Dot-Product)</span>
                </label>
                <div className="text-[11px] mt-1" style={{ color: 'var(--text-muted)' }}>
                  {useSqrtDk
                    ? `Đang chia √${attnDk} = ${res.scaleFactor}: giữ Softmax không bão hòa.`
                    : `Đang TẮT chia √d_k: tích vô hướng tăng theo d_k=${attnDk} gây bão hòa Softmax!`}
                </div>
              </div>
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-center">
              <LabVisualizerSvg
                data={{
                  kind: 'attention',
                  weights: res.weights,
                  queryLabels: ['Q1', 'Q2'],
                  keyLabels: ['K1', 'K2', 'K3'],
                }}
              />
              <div className="surface-subtle p-4 font-mono text-xs space-y-1.5 break-words">
                <div>
                  Chế độ hiện tại ({useSqrtDk ? `Chia √${attnDk}` : 'Không chia √d_k'}): max weight ={' '}
                  <strong>{res.maxWeight.toFixed(4)}</strong> (đối chiếu khi{' '}
                  {useSqrtDk ? 'tắt' : 'bật'} chia √d_k: {counterpart.maxWeight.toFixed(4)})
                </div>
                <div>Attention Softmax Weights: {formatCompactMatrix(res.weights)}</div>
                <div>Output Matrix: {formatCompactMatrix(res.output)}</div>
              </div>
            </div>
          </div>
        );
      }
      case 'lab-14-rag-chunking': {
        const sampleText =
          'AI Forge dùng Pyodide chạy Python trên trình duyệt và PyTorch CUDA trên RTX 4060 8GB với AMP fp16 để tránh tràn VRAM khi huấn luyện mô hình thị giác máy tính.';
        const sim = simulateRagChunking(sampleText, chunkSize, chunkOverlap);
        return (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="text-xs font-medium">Chunk size = {chunkSize} từ<input type="range" min={4} max={14} value={chunkSize} onChange={(e) => setChunkSize(Number(e.target.value))} className="w-full" /></label>
              <label className="text-xs font-medium">Overlap = {chunkOverlap} từ<input type="range" min={0} max={5} value={chunkOverlap} onChange={(e) => setChunkOverlap(Number(e.target.value))} className="w-full" /></label>
            </div>
            {sim.overlapClamped && (
              <div
                role="status"
                className="rounded-md border px-3 py-2 text-xs"
                style={{
                  backgroundColor: 'var(--warning-soft)',
                  borderColor: 'var(--warning)',
                  color: 'var(--text-primary)',
                }}
              >
                Đã tự kẹp <strong>Overlap hiệu dụng = {sim.effectiveOverlap} từ</strong> (nhỏ hơn Chunk size = {chunkSize}) để bảo đảm bước nhảy cửa sổ <code>step &gt;= 1</code>, tránh vòng lặp vô hạn.
              </div>
            )}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
              <LabVisualizerSvg
                data={{
                  kind: 'rag',
                  totalWords: sim.totalWords ?? 1,
                  spans: sim.spans,
                  overlap: sim.effectiveOverlap,
                }}
              />
              <div className="surface-subtle p-3 font-mono text-xs space-y-1.5">
                <div>Số đoạn sinh ra: {sim.chunks.length} (tổng {sim.totalWords} từ · ~{sim.estimatedTokens} tokens)</div>
                {sim.chunks.map((c, idx) => (
                  <div key={idx}>[Chunk {idx + 1}] {c}</div>
                ))}
              </div>
            </div>
          </div>
        );
      }
      default: {
        const gt = buildBoxMask(6, 6, 1, 1, 3, 3);
        const pred = buildBoxMask(6, 6, predX, predY, predW, predH);
        const res = computeSegmentationOverlap(pred, gt);
        return (
          <div className="space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <label className="text-xs font-medium">Pred X = {predX} px<input type="range" min={0} max={5} value={predX} onChange={(e) => setPredX(Number(e.target.value))} className="w-full" /></label>
              <label className="text-xs font-medium">Pred Y = {predY} px<input type="range" min={0} max={5} value={predY} onChange={(e) => setPredY(Number(e.target.value))} className="w-full" /></label>
              <label className="text-xs font-medium">Pred W = {predW} px<input type="range" min={1} max={4} value={predW} onChange={(e) => setPredW(Number(e.target.value))} className="w-full" /></label>
              <label className="text-xs font-medium">Pred H = {predH} px<input type="range" min={1} max={4} value={predH} onChange={(e) => setPredH(Number(e.target.value))} className="w-full" /></label>
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-center">
              <LabVisualizerSvg
                data={{
                  kind: 'iou',
                  gt,
                  pred,
                  iou: res.iou,
                  dice: res.dice,
                }}
              />
              <div className="surface-subtle p-4 font-mono text-sm space-y-1 tabular-nums">
                <div>Intersection = {res.intersection} · Union = {res.union}</div>
                <div>GT Pixels = {res.sumGt} · Pred Pixels = {res.sumPred}</div>
                <div>IoU = {res.iou.toFixed(4)} · Dice = {res.dice.toFixed(4)}</div>
              </div>
            </div>
          </div>
        );
      }
    }
  };

  const q = lab.followUpQuestion;
  const isCorrectFollow = followChoice === q.correctIndex;

  return (
    <div className="space-y-4">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <Link href="/labs" className="text-xs font-medium no-underline hover:underline" style={{ color: 'var(--accent)' }}>
            <ArrowLeft size={13} strokeWidth={1.5} className="inline mr-1" aria-hidden="true" />
            Quay lại {LAB_CATALOG.length} Phòng thí nghiệm
          </Link>
          <h1 className="text-2xl font-semibold tracking-tight m-0">{lab.titleVi}</h1>
          <p className="text-sm m-0" style={{ color: 'var(--text-secondary)' }}>
            {lab.summaryVi}
          </p>
        </div>

        <Link href={`/learn/${lab.linkedLessonId}`} className="btn-secondary text-xs no-underline">
          <BookOpen size={14} strokeWidth={1.5} aria-hidden="true" />
          <span>Mở bài học: {linkedLesson?.titleVi ?? lab.linkedLessonId}</span>
        </Link>
      </header>

      <div
        className="rounded-md border px-3.5 py-2 text-xs flex flex-wrap items-center justify-between gap-2"
        style={{
          backgroundColor: 'var(--bg-subtle)',
          borderColor: 'var(--border-strong)',
          color: 'var(--text-secondary)',
        }}
      >
        <span>
          <strong style={{ color: 'var(--text-primary)' }}>Phạm vi mô phỏng:</strong> {LAB_HONEST_DISCLOSURE}.
        </span>
      </div>

      {/* Centerpiece: Interactive Controls + Live SVG Chart */}
      <section className="surface-card p-5 space-y-4">
        <div className="pb-3 border-b space-y-1" style={{ borderColor: 'var(--border-hairline)' }}>
          <h2 className="text-sm font-semibold m-0 flex items-center gap-1.5">
            <Target size={15} strokeWidth={1.5} style={{ color: 'var(--accent)' }} aria-hidden="true" />
            <span>Mục tiêu học tập</span>
          </h2>
          <p className="text-xs m-0 leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            <MarkdownLesson inline content={lab.objectiveVi} />
          </p>
        </div>

        {renderSimulator()}
      </section>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <section className="surface-card p-4 space-y-2 text-sm">
          <h2 className="text-sm font-semibold m-0">Giải thích tác động tham số</h2>
          <p className="text-xs m-0 leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            <MarkdownLesson inline content={lab.parameterGuideVi} />
          </p>
        </section>
        <section className="surface-card p-4 space-y-2 text-sm">
          <h2 className="text-sm font-semibold m-0 flex items-center gap-1.5">
            <Compass size={15} strokeWidth={1.5} style={{ color: 'var(--accent)' }} aria-hidden="true" />
            <span>Thí nghiệm gợi ý</span>
          </h2>
          <p className="text-xs m-0 leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            <MarkdownLesson inline content={lab.guidedExperimentVi} />
          </p>
        </section>
      </div>

      <section className="surface-card p-5 space-y-3">
        <h2 className="text-base font-semibold m-0">Câu hỏi kiểm tra hiểu bản chất</h2>
        <p className="text-sm m-0 font-medium">
          <MarkdownLesson inline content={q.promptVi} />
        </p>
        <div role="radiogroup" aria-label={`Câu hỏi Lab ${lab.number}`} className="space-y-2">
          {q.optionsVi.map((opt, idx) => (
            <label
              key={idx}
              className="flex items-start gap-2.5 rounded-md border p-2.5 text-sm cursor-pointer"
              style={{
                borderColor: followChoice === idx ? 'var(--accent)' : 'var(--border-hairline)',
                backgroundColor: followChoice === idx ? 'var(--accent-soft)' : 'var(--bg-surface)',
              }}
            >
              <input
                type="radio"
                name={`lab-q-${lab.id}`}
                checked={followChoice === idx}
                onChange={() => {
                  setFollowChoice(idx);
                  setFollowChecked(false);
                }}
                className="mt-1"
              />
              <MarkdownLesson inline content={opt} />
            </label>
          ))}
        </div>
        <button
          type="button"
          className="btn-primary text-xs"
          disabled={followChoice === null}
          onClick={() => setFollowChecked(true)}
        >
          Kiểm tra câu trả lời
        </button>

        {followChecked && (
          <div
            className="rounded-md border p-3 text-xs space-y-1"
            style={{
              borderColor: isCorrectFollow ? 'var(--success)' : 'var(--danger)',
              backgroundColor: isCorrectFollow ? 'var(--success-soft)' : 'var(--danger-soft)',
            }}
          >
            <div className="font-semibold flex items-center gap-1.5">
              {isCorrectFollow ? (
                <CheckCircle2 size={15} strokeWidth={1.75} aria-hidden="true" />
              ) : (
                <XCircle size={15} strokeWidth={1.75} aria-hidden="true" />
              )}
              <span>{isCorrectFollow ? 'Chính xác!' : 'Chưa đúng — hãy thử kéo lại thanh trượt để quan sát.'}</span>
            </div>
            <div>
              <MarkdownLesson inline content={q.explanationVi} />
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
