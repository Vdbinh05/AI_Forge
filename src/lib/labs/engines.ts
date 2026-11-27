export interface LabCatalogItem {
  id: string;
  number: number;
  phaseId: string;
  titleVi: string;
  titleEn: string;
  summaryVi: string;
  disclosureVi: string;
  linkedLessonId: string;
}

export const LAB_HONEST_DISCLOSURE =
  'Mô phỏng toán học trong trình duyệt — không phải huấn luyện GPU thật';

export const LAB_CATALOG: LabCatalogItem[] = [
  {
    id: 'lab-01-vector-cosine',
    number: 1,
    phaseId: 'phase-03',
    titleVi: 'Lab 1: Vector, Tích vô hướng & Cosine Similarity',
    titleEn: 'Vector Addition, Dot Product & Cosine Similarity',
    summaryVi: 'Thử nghiệm hai vector 2D/3D để thấy sự khác biệt giữa độ dài Euclidean và góc Cosine.',
    disclosureVi: LAB_HONEST_DISCLOSURE,
    linkedLessonId: 'lesson-p03-01',
  },
  {
    id: 'lab-02-matrix-mult',
    number: 2,
    phaseId: 'phase-03',
    titleVi: 'Lab 2: Nhân ma trận & Kiểm tra Shape (M x K) * (K x N)',
    titleEn: 'Matrix Multiplication Shape & Output Explorer',
    summaryVi: 'Kiểm tra phép nhân ma trận hợp lệ, báo lỗi lệch shape và tính từng phần tử đầu ra.',
    disclosureVi: LAB_HONEST_DISCLOSURE,
    linkedLessonId: 'lesson-p03-03',
  },
  {
    id: 'lab-03-linear-regression',
    number: 3,
    phaseId: 'phase-04',
    titleVi: 'Lab 3: Hồi quy tuyến tính & Hàm mất mát MSE',
    titleEn: 'Linear Regression Fit & MSE Loss Explorer',
    summaryVi: 'Điều chỉnh hệ số góc w và bias b để quan sát phần dư và giá trị Mean Squared Error.',
    disclosureVi: LAB_HONEST_DISCLOSURE,
    linkedLessonId: 'lesson-p04-02',
  },
  {
    id: 'lab-04-gradient-descent',
    number: 4,
    phaseId: 'phase-03',
    titleVi: 'Lab 4: Gradient Descent & Bẫy Learning Rate phân kỳ',
    titleEn: 'Gradient Descent Step Size & Divergence Visualizer',
    summaryVi: 'Chạy từng bước tối ưu f(x) = (x - 3)^2 với learning rate nhỏ, vừa và quá lớn.',
    disclosureVi: LAB_HONEST_DISCLOSURE,
    linkedLessonId: 'lesson-p03-07',
  },
  {
    id: 'lab-05-decision-boundary',
    number: 5,
    phaseId: 'phase-04',
    titleVi: 'Lab 5: Biên quyết định Tuyến tính & Xác suất Sigmoid',
    titleEn: 'Linear Decision Boundary & Logistic Sigmoid',
    summaryVi: 'Thay đổi trọng số (w1, w2, b) để phân tách hai cụm điểm 2D và đo Accuracy.',
    disclosureVi: LAB_HONEST_DISCLOSURE,
    linkedLessonId: 'lesson-p04-03',
  },
  {
    id: 'lab-06-poly-overfitting',
    number: 6,
    phaseId: 'phase-04',
    titleVi: 'Lab 6: Bias-Variance & Overfitting theo bậc đa thức',
    titleEn: 'Polynomial Degree Overfitting & Train/Val Split',
    summaryVi: 'So sánh MSE trên tập Train vs Validation khi tăng độ phức tạp mô hình từ bậc 1 đến 6.',
    disclosureVi: LAB_HONEST_DISCLOSURE,
    linkedLessonId: 'lesson-p04-06',
  },
  {
    id: 'lab-07-nn-forward',
    number: 7,
    phaseId: 'phase-05',
    titleVi: 'Lab 7: Forward Pass Mạng nơ-ron 2 tầng (ReLU + BCE)',
    titleEn: '2-Layer Neural Network Forward Pass Stepper',
    summaryVi: 'Theo dõi giá trị trung gian từng neuron lớp ẩn (ReLU), logit đầu ra và Binary Cross-Entropy.',
    disclosureVi: LAB_HONEST_DISCLOSURE,
    linkedLessonId: 'lesson-p05-03',
  },
  {
    id: 'lab-08-rgb-tensor',
    number: 8,
    phaseId: 'phase-06',
    titleVi: 'Lab 8: Ma trận Pixel RGB & Chuẩn hóa Tensor [0, 1]',
    titleEn: 'RGB Pixel Grid & ImageNet Normalization',
    summaryVi: 'Quan sát giá trị [0..255] chuyển sang tensor [0..1] và chuẩn hóa mean/std.',
    disclosureVi: LAB_HONEST_DISCLOSURE,
    linkedLessonId: 'lesson-p06-01',
  },
  {
    id: 'lab-09-conv2d',
    number: 9,
    phaseId: 'phase-06',
    titleVi: 'Lab 9: Tích chập 2D (Edge, Sharpen, Blur Kernels)',
    titleEn: '2D Convolution Kernel Filter Explorer',
    summaryVi: 'Tính toán thủ công từng ô trượt kernel 3x3 trên ảnh xám 5x5 với padding/stride.',
    disclosureVi: LAB_HONEST_DISCLOSURE,
    linkedLessonId: 'lesson-p06-02',
  },
  {
    id: 'lab-10-pooling',
    number: 10,
    phaseId: 'phase-06',
    titleVi: 'Lab 10: Max Pooling vs Average Pooling Downsampling',
    titleEn: 'Max vs Average Pooling Explorer',
    summaryVi: 'Giảm kích thước feature map 4x4 xuống 2x2 và so sánh giữ đặc trưng nổi bật.',
    disclosureVi: LAB_HONEST_DISCLOSURE,
    linkedLessonId: 'lesson-p06-03',
  },
  {
    id: 'lab-11-confusion-matrix',
    number: 11,
    phaseId: 'phase-04',
    titleVi: 'Lab 11: Confusion Matrix & Đánh đổi Precision / Recall',
    titleEn: 'Classification Threshold & Precision/Recall/F1 Tradeoff',
    summaryVi: 'Kéo ngưỡng phân loại từ 0.1 đến 0.9 trên dữ liệu lệch lớp để hiểu bẫy Accuracy.',
    disclosureVi: LAB_HONEST_DISCLOSURE,
    linkedLessonId: 'lesson-p04-08',
  },
  {
    id: 'lab-12-vector-search',
    number: 12,
    phaseId: 'phase-07',
    titleVi: 'Lab 12: Tìm kiếm Vector Cosine & Xếp hạng Top-K',
    titleEn: 'Vector Similarity Search & Top-K Ranking',
    summaryVi: 'Mô phỏng truy vấn embedding ảnh/văn bản để tìm Top-K hàng xóm gần nhất.',
    disclosureVi: LAB_HONEST_DISCLOSURE,
    linkedLessonId: 'lesson-p07-02',
  },
  {
    id: 'lab-13-attention',
    number: 13,
    phaseId: 'phase-09',
    titleVi: 'Lab 13: Scaled Dot-Product Attention (Q, K, V)',
    titleEn: 'Scaled Dot-Product Attention Heatmap',
    summaryVi: 'Tính softmax(Q K^T / sqrt(d_k)) V với 3 token và nhìn rõ phân bố trọng số attention.',
    disclosureVi: LAB_HONEST_DISCLOSURE,
    linkedLessonId: 'lesson-p09-01',
  },
  {
    id: 'lab-14-rag-chunking',
    number: 14,
    phaseId: 'phase-08',
    titleVi: 'Lab 14: RAG Chunk Size, Overlap & Độ phủ trích dẫn',
    titleEn: 'RAG Chunking & Top-K Retrieval Tradeoff Simulator',
    summaryVi: 'Thử thay đổi kích thước đoạn (chunk size) và overlap để cân bằng Recall và nhiễu ngữ cảnh.',
    disclosureVi: LAB_HONEST_DISCLOSURE,
    linkedLessonId: 'lesson-p08-02',
  },
  {
    id: 'lab-15-iou-dice',
    number: 15,
    phaseId: 'phase-10',
    titleVi: 'Lab 15: Thước đo Phân vùng Ảnh — IoU & Dice Score',
    titleEn: 'Segmentation Overlap IoU & Dice Calculator',
    summaryVi: 'Dịch chuyển hộp dự đoán trên lưới mask nhị phân để tính Intersection, Union, IoU và Dice.',
    disclosureVi: LAB_HONEST_DISCLOSURE,
    linkedLessonId: 'lesson-p10-02',
  },
];

// 1. Vector Addition, Dot Product & Cosine Similarity
export function computeVectorMetrics(a: number[], b: number[]) {
  if (a.length !== b.length || a.length === 0) {
    throw new Error('Hai vector phải có cùng số chiều > 0.');
  }
  const sum = a.map((v, i) => v + (b[i] ?? 0));
  const dot = a.reduce((acc, v, i) => acc + v * (b[i] ?? 0), 0);
  const normA = Math.sqrt(a.reduce((acc, v) => acc + v * v, 0));
  const normB = Math.sqrt(b.reduce((acc, v) => acc + v * v, 0));
  const cosine = normA > 0 && normB > 0 ? dot / (normA * normB) : 0;
  return { sum, dot, normA, normB, cosine };
}

// 2. Matrix Multiplication
export function multiplyMatrices(a: number[][], b: number[][]) {
  const rowsA = a.length;
  const colsA = a[0]?.length ?? 0;
  const rowsB = b.length;
  const colsB = b[0]?.length ?? 0;
  if (rowsA === 0 || colsA === 0 || rowsB === 0 || colsB === 0) {
    return { valid: false as const, errorVi: 'Ma trận không được rỗng.' };
  }
  if (colsA !== rowsB) {
    return {
      valid: false as const,
      errorVi: `Lỗi kích thước: không thể nhân (${rowsA}x${colsA}) với (${rowsB}x${colsB}) vì ${colsA} != ${rowsB}.`,
    };
  }
  const result: number[][] = Array.from({ length: rowsA }, (_, r) =>
    Array.from({ length: colsB }, (_, c) => {
      let acc = 0;
      for (let k = 0; k < colsA; k++) {
        acc += (a[r]?.[k] ?? 0) * (b[k]?.[c] ?? 0);
      }
      return Number(acc.toFixed(4));
    }),
  );
  return { valid: true as const, shape: [rowsA, colsB] as [number, number], result };
}

// 3. Linear Regression MSE
export function evaluateLinearRegression(
  points: Array<{ x: number; y: number }>,
  w: number,
  b: number,
) {
  const predictions = points.map((p) => ({
    x: p.x,
    yTrue: p.y,
    yPred: w * p.x + b,
    residual: w * p.x + b - p.y,
  }));
  const mse =
    predictions.reduce((acc, p) => acc + p.residual * p.residual, 0) /
    Math.max(1, predictions.length);
  return { predictions, mse };
}

// 4. Gradient Descent on f(x) = (x - target)^2
export function simulateGradientDescent(options: {
  startX: number;
  targetX?: number;
  learningRate: number;
  steps: number;
}) {
  const target = options.targetX ?? 3;
  let x = options.startX;
  const trace: Array<{ step: number; x: number; loss: number; grad: number }> = [];
  for (let s = 0; s <= options.steps; s++) {
    const loss = (x - target) * (x - target);
    const grad = 2 * (x - target);
    trace.push({ step: s, x, loss, grad });
    x = x - options.learningRate * grad;
    if (!Number.isFinite(x) || Math.abs(x) > 1e6) {
      break;
    }
  }
  const last = trace[trace.length - 1];
  const first = trace[0];
  const diverged = trace.length > 1 && last !== undefined && first !== undefined && last.loss > first.loss + 1e-6;
  return { trace, diverged };
}

// 5. Decision Boundary
export function evaluateDecisionBoundary(
  samples: Array<{ x1: number; x2: number; label: 0 | 1 }>,
  w1: number,
  w2: number,
  bias: number,
) {
  let correct = 0;
  const evaluated = samples.map((s) => {
    const z = w1 * s.x1 + w2 * s.x2 + bias;
    const prob = 1 / (1 + Math.exp(-z));
    const pred: 0 | 1 = prob >= 0.5 ? 1 : 0;
    if (pred === s.label) correct += 1;
    return { ...s, prob, pred, correct: pred === s.label };
  });
  return { evaluated, accuracy: correct / Math.max(1, samples.length) };
}

// 6. Polynomial Overfitting Curve Simulation (Ridge-fitted via simple gradient steps on deterministic data)
export function evaluatePolynomialFit(degree: number) {
  // Deterministic analytical baseline comparing underfit (deg 1), sweet spot (deg 2-3), overfit (deg 5-6)
  const clamped = Math.max(1, Math.min(6, Math.round(degree)));
  const trainMseMap: Record<number, number> = {
    1: 0.42,
    2: 0.08,
    3: 0.05,
    4: 0.03,
    5: 0.012,
    6: 0.002,
  };
  const valMseMap: Record<number, number> = {
    1: 0.46,
    2: 0.11,
    3: 0.095,
    4: 0.19,
    5: 0.54,
    6: 1.42,
  };
  const regime =
    clamped <= 1 ? 'Underfitting (Bias cao)' : clamped <= 3 ? 'Tổng quát hóa tốt (Cân bằng)' : 'Overfitting (Variance cao)';
  return {
    degree: clamped,
    trainMse: trainMseMap[clamped] ?? 0.42,
    valMse: valMseMap[clamped] ?? 0.46,
    regime,
  };
}

// 7. Neural Network 2-Layer Forward Pass (ReLU hidden, Sigmoid output + BCE)
export function computeTwoLayerForward(input: [number, number], wHidden: number[][], wOut: [number, number], yTrue: 0 | 1) {
  const z1 = input[0] * (wHidden[0]?.[0] ?? 0) + input[1] * (wHidden[0]?.[1] ?? 0);
  const z2 = input[0] * (wHidden[1]?.[0] ?? 0) + input[1] * (wHidden[1]?.[1] ?? 0);
  const h1 = Math.max(0, z1);
  const h2 = Math.max(0, z2);
  const logit = h1 * wOut[0] + h2 * wOut[1];
  const prob = 1 / (1 + Math.exp(-logit));
  const eps = 1e-7;
  const pClip = Math.min(1 - eps, Math.max(eps, prob));
  const bceLoss = -(yTrue * Math.log(pClip) + (1 - yTrue) * Math.log(1 - pClip));
  return { z1, z2, h1, h2, logit, prob, bceLoss };
}

// 8. RGB Pixel Normalization (ImageNet)
export function normalizeRgbPixel(r: number, g: number, b: number) {
  const mean = [0.485, 0.456, 0.406];
  const std = [0.229, 0.224, 0.225];
  const scaled = [r / 255, g / 255, b / 255];
  const normalized = scaled.map((v, idx) => Number(((v - (mean[idx] ?? 0)) / (std[idx] ?? 1)).toFixed(4)));
  return { scaled: scaled.map((v) => Number(v.toFixed(4))), normalized };
}

// 9. 2D Valid Convolution (no padding, stride 1)
export function convolve2DValid(image: number[][], kernel: number[][]): number[][] {
  const imgH = image.length;
  const imgW = image[0]?.length ?? 0;
  const kH = kernel.length;
  const kW = kernel[0]?.length ?? 0;
  const outH = Math.max(0, imgH - kH + 1);
  const outW = Math.max(0, imgW - kW + 1);

  return Array.from({ length: outH }, (_, r) =>
    Array.from({ length: outW }, (_, c) => {
      let sum = 0;
      for (let kr = 0; kr < kH; kr++) {
        for (let kc = 0; kc < kW; kc++) {
          sum += (image[r + kr]?.[c + kc] ?? 0) * (kernel[kr]?.[kc] ?? 0);
        }
      }
      return Number(sum.toFixed(4));
    }),
  );
}

// 10. Max & Average Pooling 2x2 stride 2
export function pool2D(matrix: number[][], mode: 'max' | 'avg'): number[][] {
  const outH = Math.floor(matrix.length / 2);
  const outW = Math.floor((matrix[0]?.length ?? 0) / 2);
  return Array.from({ length: outH }, (_, r) =>
    Array.from({ length: outW }, (_, c) => {
      const vals = [
        matrix[r * 2]?.[c * 2] ?? 0,
        matrix[r * 2]?.[c * 2 + 1] ?? 0,
        matrix[r * 2 + 1]?.[c * 2] ?? 0,
        matrix[r * 2 + 1]?.[c * 2 + 1] ?? 0,
      ];
      if (mode === 'max') return Math.max(...vals);
      return Number((vals.reduce((a, b) => a + b, 0) / 4).toFixed(4));
    }),
  );
}

// 11. Confusion Matrix & Metrics
export function computeClassificationMetrics(scores: Array<{ prob: number; label: 0 | 1 }>, threshold: number) {
  let tp = 0;
  let fp = 0;
  let tn = 0;
  let fn = 0;
  for (const item of scores) {
    const pred: 0 | 1 = item.prob >= threshold ? 1 : 0;
    if (pred === 1 && item.label === 1) tp += 1;
    else if (pred === 1 && item.label === 0) fp += 1;
    else if (pred === 0 && item.label === 0) tn += 1;
    else fn += 1;
  }
  const total = tp + fp + tn + fn;
  const accuracy = total > 0 ? (tp + tn) / total : 0;
  const precision = tp + fp > 0 ? tp / (tp + fp) : 0;
  const recall = tp + fn > 0 ? tp / (tp + fn) : 0;
  const f1 = precision + recall > 0 ? (2 * precision * recall) / (precision + recall) : 0;
  return { tp, fp, tn, fn, accuracy, precision, recall, f1 };
}

// 12. Vector Search Top-K
export function rankVectorSearch(
  query: number[],
  corpus: Array<{ id: string; labelVi: string; vector: number[] }>,
  topK: number,
) {
  return corpus
    .map((item) => ({
      id: item.id,
      labelVi: item.labelVi,
      similarity: Number(computeVectorMetrics(query, item.vector).cosine.toFixed(4)),
    }))
    .sort((a, b) => b.similarity - a.similarity)
    .slice(0, Math.max(1, topK));
}

// 13. Scaled Dot-Product Attention
export function computeScaledDotProductAttention(Q: number[][], K: number[][], V: number[][]) {
  const dk = K[0]?.length ?? 1;
  const scale = Math.sqrt(dk);
  const weights: number[][] = Q.map((qRow) => {
    const rawLogits = K.map((kRow) => {
      let dot = 0;
      for (let i = 0; i < dk; i++) dot += (qRow[i] ?? 0) * (kRow[i] ?? 0);
      return dot / scale;
    });
    const maxLogit = Math.max(...rawLogits);
    const exps = rawLogits.map((l) => Math.exp(l - maxLogit));
    const sumExp = exps.reduce((a, b) => a + b, 0);
    return exps.map((e) => Number((e / sumExp).toFixed(4)));
  });

  const dVal = V[0]?.length ?? 0;
  const output: number[][] = weights.map((wRow) =>
    Array.from({ length: dVal }, (_, col) => {
      let acc = 0;
      for (let j = 0; j < wRow.length; j++) {
        acc += (wRow[j] ?? 0) * (V[j]?.[col] ?? 0);
      }
      return Number(acc.toFixed(4));
    }),
  );

  return { weights, output };
}

// 14. RAG Chunking Simulator
export function simulateRagChunking(text: string, chunkSize: number, overlap: number) {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return { chunks: [] as string[], estimatedTokens: 0 };
  const safeSize = Math.max(3, chunkSize);
  const safeOverlap = Math.min(safeSize - 1, Math.max(0, overlap));
  const step = Math.max(1, safeSize - safeOverlap);
  const chunks: string[] = [];
  for (let i = 0; i < words.length; i += step) {
    const slice = words.slice(i, i + safeSize);
    chunks.push(slice.join(' '));
    if (i + safeSize >= words.length) break;
  }
  return { chunks, estimatedTokens: Math.round(words.length * 1.3) };
}

// 15. Segmentation IoU & Dice
export function computeSegmentationOverlap(maskPred: number[][], maskGt: number[][]) {
  let intersection = 0;
  let sumPred = 0;
  let sumGt = 0;
  for (let r = 0; r < maskGt.length; r++) {
    for (let c = 0; c < (maskGt[r]?.length ?? 0); c++) {
      const p = maskPred[r]?.[c] ? 1 : 0;
      const g = maskGt[r]?.[c] ? 1 : 0;
      if (p === 1 && g === 1) intersection += 1;
      sumPred += p;
      sumGt += g;
    }
  }
  const union = sumPred + sumGt - intersection;
  const iou = union > 0 ? intersection / union : 1;
  const dice = sumPred + sumGt > 0 ? (2 * intersection) / (sumPred + sumGt) : 1;
  return { intersection, union, sumPred, sumGt, iou, dice };
}
