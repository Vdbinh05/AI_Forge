'use client';

import { useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import {
  LAB_CATALOG,
  LAB_HONEST_DISCLOSURE,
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

export default function LabDetailPage() {
  const params = useParams<{ labId: string }>();
  const labId = params?.labId ?? '';
  const lab = LAB_CATALOG.find((item) => item.id === labId);

  // Interactive parameters shared across the 15 math explorers
  const [vecAx, setVecAx] = useState(3);
  const [vecAy, setVecAy] = useState(4);
  const [vecBx, setVecBx] = useState(4);
  const [vecBy, setVecBy] = useState(3);

  const [matColsA, setMatColsA] = useState(3);
  const [regW, setRegW] = useState(2);
  const [regB, setRegB] = useState(1);
  const [gdLr, setGdLr] = useState(0.2);
  const [polyDeg, setPolyDeg] = useState(2);
  const [dbW1, setDbW1] = useState(1.2);
  const [dbBias, setDbBias] = useState(-3);
  const [nnX1, setNnX1] = useState(1.5);
  const [rgbR, setRgbR] = useState(128);
  const [convKernelPreset, setConvKernelPreset] = useState<'edge' | 'blur' | 'sharpen'>('edge');
  const [poolMode, setPoolMode] = useState<'max' | 'avg'>('max');
  const [clfThreshold, setClfThreshold] = useState(0.5);
  const [topK, setTopK] = useState(2);
  const [attnScale, setAttnScale] = useState(1);
  const [chunkSize, setChunkSize] = useState(6);
  const [chunkOverlap, setChunkOverlap] = useState(2);
  const [predShiftX, setPredShiftX] = useState(1);

  if (!lab) {
    return (
      <div className="space-y-4">
        <h1 className="text-xl font-bold">Không tìm thấy phòng thí nghiệm: {labId}</h1>
        <Link href="/labs" className="btn-secondary no-underline">
          <ArrowLeft size={15} aria-hidden="true" />
          <span>Quay lại danh sách 15 Lab</span>
        </Link>
      </div>
    );
  }

  const renderSimulator = () => {
    switch (lab.id) {
      case 'lab-01-vector-cosine': {
        const res = computeVectorMetrics([vecAx, vecAy], [vecBx, vecBy]);
        return (
          <div className="space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <label className="text-xs">
                Vector A.x ({vecAx})
                <input type="range" min={-5} max={5} value={vecAx} onChange={(e) => setVecAx(Number(e.target.value))} className="w-full" />
              </label>
              <label className="text-xs">
                Vector A.y ({vecAy})
                <input type="range" min={-5} max={5} value={vecAy} onChange={(e) => setVecAy(Number(e.target.value))} className="w-full" />
              </label>
              <label className="text-xs">
                Vector B.x ({vecBx})
                <input type="range" min={-5} max={5} value={vecBx} onChange={(e) => setVecBx(Number(e.target.value))} className="w-full" />
              </label>
              <label className="text-xs">
                Vector B.y ({vecBy})
                <input type="range" min={-5} max={5} value={vecBy} onChange={(e) => setVecBy(Number(e.target.value))} className="w-full" />
              </label>
            </div>
            <div className="surface-subtle p-4 font-mono text-sm space-y-1 tabular-nums">
              <div>A + B = [{res.sum.join(', ')}]</div>
              <div>Dot Product (A · B) = {res.dot}</div>
              <div>||A|| = {res.normA.toFixed(4)} · ||B|| = {res.normB.toFixed(4)}</div>
              <div>Cosine Similarity = {res.cosine.toFixed(4)}</div>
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
            <label className="block text-xs">
              Số cột ma trận A (2 x {matColsA}) nhân với B (3 x 2):
              <input type="range" min={2} max={4} value={matColsA} onChange={(e) => setMatColsA(Number(e.target.value))} className="ml-3" />
            </label>
            <div className="surface-subtle p-4 font-mono text-sm">
              {out.valid ? (
                <div>Hợp lệ! Shape kết quả: ({out.shape.join(' x ')}), giá trị: {JSON.stringify(out.result)}</div>
              ) : (
                <div style={{ color: 'var(--danger)' }}>{out.errorVi}</div>
              )}
            </div>
          </div>
        );
      }
      case 'lab-03-linear-regression': {
        const pts = [{ x: 1, y: 3 }, { x: 2, y: 5 }, { x: 3, y: 7 }, { x: 4, y: 9 }];
        const res = evaluateLinearRegression(pts, regW, regB);
        return (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <label className="text-xs">
                Trọng số w = {regW}
                <input type="range" min={0} max={4} step={0.5} value={regW} onChange={(e) => setRegW(Number(e.target.value))} className="w-full" />
              </label>
              <label className="text-xs">
                Bias b = {regB}
                <input type="range" min={-2} max={4} step={0.5} value={regB} onChange={(e) => setRegB(Number(e.target.value))} className="w-full" />
              </label>
            </div>
            <div className="surface-subtle p-4 font-mono text-sm tabular-nums">
              MSE Loss = {res.mse.toFixed(4)} (Mục tiêu tối ưu w=2, b=1 → MSE=0)
            </div>
          </div>
        );
      }
      case 'lab-04-gradient-descent': {
        const sim = simulateGradientDescent({ startX: 8, targetX: 3, learningRate: gdLr, steps: 6 });
        return (
          <div className="space-y-4">
            <label className="block text-xs">
              Learning rate η = {gdLr} (Thử &gt;= 1.05 để thấy phân kỳ!)
              <input type="range" min={0.05} max={1.2} step={0.05} value={gdLr} onChange={(e) => setGdLr(Number(e.target.value))} className="w-full" />
            </label>
            <div className="text-xs font-semibold" style={{ color: sim.diverged ? 'var(--danger)' : 'var(--success)' }}>
              {sim.diverged ? 'Cảnh báo: Loss đang phân kỳ do learning rate quá lớn!' : 'Đang hội tụ về cực tiểu x = 3.'}
            </div>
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
            <div className="grid grid-cols-2 gap-4">
              <label className="text-xs">w1 = {dbW1}<input type="range" min={-2} max={3} step={0.2} value={dbW1} onChange={(e) => setDbW1(Number(e.target.value))} className="w-full" /></label>
              <label className="text-xs">bias = {dbBias}<input type="range" min={-6} max={2} step={0.5} value={dbBias} onChange={(e) => setDbBias(Number(e.target.value))} className="w-full" /></label>
            </div>
            <div className="surface-subtle p-4 font-mono text-sm">
              Accuracy: {Math.round(res.accuracy * 100)}% ({res.evaluated.filter((e) => e.correct).length}/{samples.length} điểm đúng)
            </div>
          </div>
        );
      }
      case 'lab-06-poly-overfitting': {
        const res = evaluatePolynomialFit(polyDeg);
        return (
          <div className="space-y-4">
            <label className="block text-xs">
              Bậc đa thức (Degree) = {res.degree}
              <input type="range" min={1} max={6} value={polyDeg} onChange={(e) => setPolyDeg(Number(e.target.value))} className="w-full" />
            </label>
            <div className="surface-subtle p-4 font-mono text-sm space-y-1">
              <div>Trạng thái: <strong>{res.regime}</strong></div>
              <div>Train MSE: {res.trainMse} · Validation MSE: {res.valMse}</div>
            </div>
          </div>
        );
      }
      case 'lab-07-nn-forward': {
        const res = computeTwoLayerForward([nnX1, 0.5], [[1, -0.5], [-1, 2]], [0.8, 1.2], 1);
        return (
          <div className="space-y-4">
            <label className="block text-xs">Đầu vào x1 = {nnX1}<input type="range" min={-2} max={3} step={0.5} value={nnX1} onChange={(e) => setNnX1(Number(e.target.value))} className="w-full" /></label>
            <div className="surface-subtle p-4 font-mono text-sm space-y-1">
              <div>Hidden ReLU: h1={res.h1.toFixed(3)}, h2={res.h2.toFixed(3)}</div>
              <div>Logit: {res.logit.toFixed(3)} → Sigmoid P(y=1) = {res.prob.toFixed(4)}</div>
              <div>Binary Cross-Entropy Loss (label=1): {res.bceLoss.toFixed(4)}</div>
            </div>
          </div>
        );
      }
      case 'lab-08-rgb-tensor': {
        const res = normalizeRgbPixel(rgbR, 64, 255);
        return (
          <div className="space-y-4">
            <label className="block text-xs">Kênh Đỏ (R) = {rgbR}<input type="range" min={0} max={255} value={rgbR} onChange={(e) => setRgbR(Number(e.target.value))} className="w-full" /></label>
            <div className="surface-subtle p-4 font-mono text-sm space-y-1">
              <div>Pixel [0..255]: [{rgbR}, 64, 255]</div>
              <div>Tensor [0..1]: [{res.scaled.join(', ')}]</div>
              <div>ImageNet Normalized: [{res.normalized.join(', ')}]</div>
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
          blur: [[1/9, 1/9, 1/9], [1/9, 1/9, 1/9], [1/9, 1/9, 1/9]],
          sharpen: [[0, -1, 0], [-1, 5, -1], [0, -1, 0]],
        };
        const out = convolve2DValid(image, kernels[convKernelPreset]);
        return (
          <div className="space-y-4">
            <div className="flex gap-2">
              {(['edge', 'blur', 'sharpen'] as const).map((k) => (
                <button key={k} type="button" className="btn-secondary text-xs" onClick={() => setConvKernelPreset(k)}>
                  Kernel: {k}
                </button>
              ))}
            </div>
            <pre className="surface-subtle p-4 font-mono text-xs overflow-x-auto m-0">
              Output Feature Map (3x3): {JSON.stringify(out)}
            </pre>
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
            <div className="flex gap-2">
              <button type="button" className="btn-secondary text-xs" onClick={() => setPoolMode('max')}>MaxPool 2x2</button>
              <button type="button" className="btn-secondary text-xs" onClick={() => setPoolMode('avg')}>AvgPool 2x2</button>
            </div>
            <div className="surface-subtle p-4 font-mono text-sm">
              {poolMode.toUpperCase()} Pooling (4x4 → 2x2): {JSON.stringify(out)}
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
            <label className="block text-xs">Ngưỡng quyết định (Threshold) = {clfThreshold.toFixed(2)}<input type="range" min={0.1} max={0.95} step={0.05} value={clfThreshold} onChange={(e) => setClfThreshold(Number(e.target.value))} className="w-full" /></label>
            <div className="surface-subtle p-4 font-mono text-sm space-y-1 tabular-nums">
              <div>TP={m.tp} · FP={m.fp} · TN={m.tn} · FN={m.fn}</div>
              <div>Accuracy={m.accuracy.toFixed(3)} · Precision={m.precision.toFixed(3)} · Recall={m.recall.toFixed(3)} · F1={m.f1.toFixed(3)}</div>
            </div>
          </div>
        );
      }
      case 'lab-12-vector-search': {
        const corpus = [
          { id: 'img-cat', labelVi: 'Ảnh mèo trắng', vector: [0.9, 0.2, 0.1] },
          { id: 'img-dog', labelVi: 'Ảnh chó corgi', vector: [0.8, 0.4, 0.2] },
          { id: 'img-car', labelVi: 'Ảnh ô tô tải', vector: [0.1, 0.1, 0.95] },
        ];
        const ranked = rankVectorSearch([0.85, 0.25, 0.1], corpus, topK);
        return (
          <div className="space-y-4">
            <label className="block text-xs">Top-K = {topK}<input type="range" min={1} max={3} value={topK} onChange={(e) => setTopK(Number(e.target.value))} className="w-full" /></label>
            <div className="surface-subtle p-4 font-mono text-xs space-y-1">
              {ranked.map((r, i) => (
                <div key={r.id}>#{i + 1} {r.labelVi} ({r.id}) — Cosine: {r.similarity}</div>
              ))}
            </div>
          </div>
        );
      }
      case 'lab-13-attention': {
        const Q = [[attnScale, 0], [0, attnScale]];
        const K = [[1, 0], [0, 1], [0.5, 0.5]];
        const V = [[1, 0], [0, 1], [1, 1]];
        const res = computeScaledDotProductAttention(Q, K, V);
        return (
          <div className="space-y-4">
            <label className="block text-xs">Cường độ Query = {attnScale}<input type="range" min={0.5} max={4} step={0.5} value={attnScale} onChange={(e) => setAttnScale(Number(e.target.value))} className="w-full" /></label>
            <div className="surface-subtle p-4 font-mono text-xs space-y-1">
              <div>Attention Softmax Weights: {JSON.stringify(res.weights)}</div>
              <div>Output Matrix: {JSON.stringify(res.output)}</div>
            </div>
          </div>
        );
      }
      case 'lab-14-rag-chunking': {
        const sampleText =
          'AI Forge V2 dùng Pyodide chạy Python trên trình duyệt và PyTorch CUDA trên RTX 4060 8GB với AMP fp16 để tránh tràn VRAM khi huấn luyện mô hình thị giác máy tính.';
        const sim = simulateRagChunking(sampleText, chunkSize, chunkOverlap);
        return (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <label className="text-xs">Chunk size (từ) = {chunkSize}<input type="range" min={4} max={14} value={chunkSize} onChange={(e) => setChunkSize(Number(e.target.value))} className="w-full" /></label>
              <label className="text-xs">Overlap (từ) = {chunkOverlap}<input type="range" min={0} max={5} value={chunkOverlap} onChange={(e) => setChunkOverlap(Number(e.target.value))} className="w-full" /></label>
            </div>
            <div className="surface-subtle p-3 font-mono text-xs space-y-1.5">
              <div>Số đoạn sinh ra: {sim.chunks.length}</div>
              {sim.chunks.map((c, idx) => (
                <div key={idx}>[Chunk {idx + 1}] {c}</div>
              ))}
            </div>
          </div>
        );
      }
      default: {
        // lab-15-iou-dice
        const gt = [
          [1, 1, 0, 0],
          [1, 1, 0, 0],
          [0, 0, 0, 0],
        ];
        const pred = [
          [predShiftX === 0 ? 1 : 0, 1, predShiftX >= 1 ? 1 : 0, 0],
          [predShiftX === 0 ? 1 : 0, 1, predShiftX >= 1 ? 1 : 0, 0],
          [0, 0, 0, 0],
        ];
        const res = computeSegmentationOverlap(pred, gt);
        return (
          <div className="space-y-4">
            <label className="block text-xs">
              Dịch ngang Mask dự đoán (shift = {predShiftX} cột):
              <input type="range" min={0} max={2} value={predShiftX} onChange={(e) => setPredShiftX(Number(e.target.value))} className="w-full" />
            </label>
            <div className="surface-subtle p-4 font-mono text-sm space-y-1 tabular-nums">
              <div>Intersection = {res.intersection} · Union = {res.union}</div>
              <div>IoU = {res.iou.toFixed(4)} · Dice = {res.dice.toFixed(4)}</div>
            </div>
          </div>
        );
      }
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <Link href="/labs" className="text-xs font-medium no-underline hover:underline" style={{ color: 'var(--accent)' }}>
          <ArrowLeft size={13} className="inline mr-1" aria-hidden="true" />
          Quay lại 15 Phòng thí nghiệm
        </Link>
        <h1 className="text-2xl font-bold tracking-tight mt-1 m-0">{lab.titleVi}</h1>
        <p className="text-sm mt-1 m-0" style={{ color: 'var(--text-secondary)' }}>
          {lab.summaryVi}
        </p>
      </div>

      <div
        className="rounded-md border px-3.5 py-2 text-xs"
        style={{
          backgroundColor: 'var(--warning-soft)',
          borderColor: 'var(--warning)',
        }}
      >
        <strong>Lưu ý trung thực:</strong> {LAB_HONEST_DISCLOSURE}.
      </div>

      <section className="surface-card p-5">{renderSimulator()}</section>
    </div>
  );
}
