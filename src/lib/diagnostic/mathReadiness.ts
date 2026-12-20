import type { DiagnosticResult, LearningPath } from '@/types/domain';
import type { WeeklyActivity } from '@/lib/content/curriculum';

/**
 * Targeted Math Stage Micro-Checks & Short Remedial Engine (Section 5).
 * Instead of forcing a university student who already took some college math to repeat all basic math
 * OR blindly assuming complete mastery, evaluates 3 concrete applied-math sub-stages right before the
 * phase that relies on them:
 *   1. MATH_LINALG     -> Vector norms, matrix shapes (M x K) @ (K x N), cosine & projections (Phase 3.1-3.4 / Phase 7)
 *   2. MATH_CALCULUS   -> Partial derivatives, numerical gradient & chain rule (Phase 3.7-3.10 / Phase 5 PyTorch)
 *   3. MATH_PROB_STATS -> Conditional probability, variance/CI, cost-sensitive metrics & A/B p-value traps (Phase 4 ML & Track DA)
 */

export type MathSubStageId = 'MATH_LINALG' | 'MATH_CALCULUS' | 'MATH_PROB_STATS';

export interface MathStageMetadata {
  stage: MathSubStageId;
  titleVi: string;
  subtitleVi: string;
  relevantPaths: LearningPath[];
}

export const MATH_STAGE_METADATA: Record<MathSubStageId, MathStageMetadata> = {
  MATH_LINALG: {
    stage: 'MATH_LINALG',
    titleVi: 'Đại số tuyến tính ứng dụng',
    subtitleVi: 'Khớp chiều Ma trận (M×K)@(K×N), Chuẩn L2 & Độ tương đồng Cosine',
    relevantPaths: ['AI_ENGINEER'],
  },
  MATH_CALCULUS: {
    stage: 'MATH_CALCULUS',
    titleVi: 'Giải tích & Tối ưu hóa Gradient',
    subtitleVi: 'Đạo hàm riêng, Quy tắc dây chuyền (Chain Rule) & Sai phân hữu hạn',
    relevantPaths: ['AI_ENGINEER'],
  },
  MATH_PROB_STATS: {
    stage: 'MATH_PROB_STATS',
    titleVi: 'Xác suất, Thống kê & Thước đo Thực nghiệm',
    subtitleVi: 'Precision/Recall lệch lớp, Khoảng tin cậy 95% & Bẫy Peeking A/B Test',
    relevantPaths: ['AI_ENGINEER', 'DATA_ANALYST'],
  },
};

export interface MathMicroCheckItem {
  id: string;
  stage: MathSubStageId;
  promptVi: string;
  type: 'NUMERIC' | 'SINGLE_CHOICE';
  optionsVi?: string[];
  correctIndex?: number;
  numericAnswer?: number;
  numericTolerance?: number;
  explanationVi: string;
  targetPhaseIds: string[];
}

/**
 * Safe public prompt shape for UI rendering that strictly omits `correctIndex`,
 * `numericAnswer`, `numericTolerance`, and `explanationVi` so answer keys are NEVER leaked before submission.
 */
export interface PublicMathMicroCheckPrompt {
  id: string;
  stage: MathSubStageId;
  stageTitleVi: string;
  stageSubtitleVi: string;
  relevantForDataAnalyst: boolean;
  promptVi: string;
  type: 'NUMERIC' | 'SINGLE_CHOICE';
  optionsVi?: string[];
  targetPhaseIds: string[];
}

export interface MathMicroCheckAnswerFeedback {
  questionId: string;
  stage: MathSubStageId;
  answered: boolean;
  correct: boolean | null;
  explanationVi: string | null;
}

export interface MathStageRemedialSpec {
  stage: MathSubStageId;
  afterRefId: string;
  fallbackBeforeRefId: string;
  daAfterRefId?: string;
  daFallbackBeforeRefId?: string;
  activity: WeeklyActivity;
  workedSummaryVi: string;
  recheckQuestionId: string;
}

export interface PublicMathRemedialDrillView {
  refId: string;
  stage: MathSubStageId;
  stageTitleVi: string;
  stageSubtitleVi: string;
  relevantForDataAnalyst: boolean;
  titleVi: string;
  minutes: number;
  workedSummaryVi: string;
  anchorLessonId: string;
  anchorLessonHref: string;
  recheckQuestion: PublicMathMicroCheckPrompt;
  stageQuestions: PublicMathMicroCheckPrompt[];
}

export const MATH_STAGE_MICRO_CHECKS: MathMicroCheckItem[] = [
  {
    id: 'math-mc-linalg-1',
    stage: 'MATH_LINALG',
    type: 'SINGLE_CHOICE',
    promptVi:
      'Batch đặc trưng $X$ có shape `(16, 64)` nhân với ma trận trọng số $W$ có shape `(64, 10)` và cộng bias `(10,)`. Kết quả $X @ W + b$ có shape nào?',
    optionsVi: ['`(16, 10)`', '`(64, 64)`', '`(10, 16)`', 'Lỗi lệch chiều vì `16 != 10`'],
    correctIndex: 0,
    explanationVi:
      'Chiều trong cùng khớp (`64 == 64`) cho kết quả `(16, 10)`, sau đó bias `(10,)` broadcast theo từng hàng.',
    targetPhaseIds: ['phase-03', 'phase-05', 'phase-07'],
  },
  {
    id: 'math-mc-linalg-2',
    stage: 'MATH_LINALG',
    type: 'NUMERIC',
    promptVi:
      'Cho hai vector $a = [3, 4]$ và $b = [6, 8]$. Tính độ tương đồng Cosine $\\cos(a, b) = \\frac{a \\cdot b}{\\|a\\|_2 \\|b\\|_2}$.',
    numericAnswer: 1.0,
    numericTolerance: 0.01,
    explanationVi:
      '$a \\cdot b = 18 + 32 = 50$, $\\|a\\|_2 = 5$, $\\|b\\|_2 = 10 \\Rightarrow 50 / (5 \\times 10) = 1.0$ (hai vector cùng hướng).',
    targetPhaseIds: ['phase-03', 'phase-07'],
  },
  {
    id: 'math-mc-calc-1',
    stage: 'MATH_CALCULUS',
    type: 'NUMERIC',
    promptVi:
      'Cho hàm mất mát một biến $L(w) = (2w - 6)^2$. Tại $w = 4$, đạo hàm $\\frac{dL}{dw}$ bằng bao nhiêu?',
    numericAnswer: 8,
    numericTolerance: 0.01,
    explanationVi:
      'Theo quy tắc dây chuyền (chain rule): $\\frac{dL}{dw} = 2(2w - 6) \\cdot 2 = 4(2w - 6)$. Thay $w = 4$ được $4(8 - 6) = 8$ (gradient dương nên bước cập nhật $w \\leftarrow w - \\eta \\cdot 8$ sẽ giảm $w$ về $3$).',
    targetPhaseIds: ['phase-03', 'phase-05'],
  },
  {
    id: 'math-mc-calc-2',
    stage: 'MATH_CALCULUS',
    type: 'SINGLE_CHOICE',
    promptVi:
      'Khi kiểm tra gradient giải tích bằng sai phân hữu hạn hai phía $\\frac{f(w + \\epsilon) - f(w - \\epsilon)}{2\\epsilon}$ với $\\epsilon = 10^{-5}$, vì sao công thức hai phía chính xác hơn một phía $\\frac{f(w + \\epsilon) - f(w)}{\\epsilon}$?',
    optionsVi: [
      'Sai số cắt cụt bậc hai triệt tiêu nhau, đạt cấp $O(\\epsilon^2)$ thay vì $O(\\epsilon)$',
      'Không bao giờ gặp sai số dấu phẩy động ngay cả khi $\\epsilon = 10^{-30}$',
      'Giảm một nửa số lần tính hàm $f$ trên mỗi tham số',
      'Tự động chuẩn hóa learning rate về khoảng $(0, 1)$',
    ],
    correctIndex: 0,
    explanationVi:
      'Khai triển Taylor hai phía triệt tiêu số hạng bậc chẵn $f\'\'(w)\\epsilon^2 / 2$, giảm sai số xấp xỉ xuống $O(\\epsilon^2)$.',
    targetPhaseIds: ['phase-03', 'phase-05'],
  },
  {
    id: 'math-mc-stats-1',
    stage: 'MATH_PROB_STATS',
    type: 'NUMERIC',
    promptVi:
      'Trên tập kiểm thử 1.000 đơn hàng gian lận lệch lớp (chỉ có 20 đơn gian lận thật), mô hình dự đoán 25 đơn là gian lận và bắt trúng 15 đơn thật (`TP = 15`, `FP = 10`, `FN = 5`). Tính Recall của lớp gian lận (dưới dạng số thập phân từ 0 đến 1).',
    numericAnswer: 0.75,
    numericTolerance: 0.01,
    explanationVi:
      '$\\text{Recall} = \\frac{TP}{TP + FN} = \\frac{15}{15 + 5} = 0.75$ (trong khi Accuracy là $985/1000 = 0.985$ dễ gây ảo tưởng nếu bỏ qua Recall/Precision).',
    targetPhaseIds: ['phase-04', 'track-da'],
  },
  {
    id: 'math-mc-stats-2',
    stage: 'MATH_PROB_STATS',
    type: 'SINGLE_CHOICE',
    promptVi:
      'Trong thử nghiệm A/B testing tỷ lệ chuyển đổi website (cỡ mẫu thiết kế 10.000 người/nhóm trong 14 ngày), nếu kiểm tra `p-value` mỗi ngày và dừng thí nghiệm ngay ngày thứ 2 khi thấy `p = 0.04`, hệ quả thống kê là gì?',
    optionsVi: [
      'Tỷ lệ dương tính giả (Type I error / False Positive) phình to vượt xa mức $\\alpha = 0.05$ do lỗi nhìn trộm lặp lại (peeking)',
      'Độ mạnh thống kê (Statistical Power) tăng lên 99% và tiết kiệm thời gian hợp lệ',
      'Khoảng tin cậy 95% tự động thu hẹp hơn so với chạy đủ 10.000 mẫu',
      'p-value ngày thứ 2 chứng minh xác suất giả thuyết đối đúng là 96%',
    ],
    correctIndex: 0,
    explanationVi:
      'Kiểm tra lặp lại và dừng sớm khi chưa đủ cỡ mẫu thiết kế (peeking) làm tăng mạnh xác suất kết luận nhầm nhiễu ngẫu nhiên là hiệu quả thật.',
    targetPhaseIds: ['phase-04', 'track-da'],
  },
];

export const MATH_STAGE_REMEDIALS: Record<MathSubStageId, MathStageRemedialSpec> = {
  MATH_LINALG: {
    stage: 'MATH_LINALG',
    afterRefId: 'lesson-p03-02',
    fallbackBeforeRefId: 'lesson-p03-03',
    activity: {
      refId: 'drill-math-linalg',
      kind: 'practice-drill',
      titleVi: 'Bài bù Toán ngắn (30p): Khớp chiều Ma trận (M×K)@(K×N), Chuẩn L2 & Cosine',
      minutes: 30,
    },
    workedSummaryVi:
      'Ví dụ số nhỏ: X shape (2, 3) @ W shape (3, 2) -> (2, 2); chuẩn hóa L2 chia từng hàng cho sqrt(sum(x_i^2) + 1e-12) rồi kiểm tra lại với math-mc-linalg-1..2.',
    recheckQuestionId: 'math-mc-linalg-1',
  },
  MATH_CALCULUS: {
    stage: 'MATH_CALCULUS',
    afterRefId: 'lesson-p03-07',
    fallbackBeforeRefId: 'lesson-p03-08',
    activity: {
      refId: 'drill-math-calculus-grad',
      kind: 'practice-drill',
      titleVi: 'Bài bù Toán ngắn (30p): Đạo hàm riêng, Chain Rule & Kiểm chứng Gradient bằng số',
      minutes: 30,
    },
    workedSummaryVi:
      'Ví dụ số nhỏ: Tính tay dL/dw cho L(w)=(2w-6)^2 tại w=4 (=8), đối chiếu finite-difference hai phía với eps=1e-5 và kiểm tra hướng bước nhảy -lr * grad.',
    recheckQuestionId: 'math-mc-calc-1',
  },
  MATH_PROB_STATS: {
    stage: 'MATH_PROB_STATS',
    afterRefId: 'lesson-p03-06',
    fallbackBeforeRefId: 'lesson-p04-01',
    daAfterRefId: 'lesson-da-05',
    daFallbackBeforeRefId: 'lesson-da-07',
    activity: {
      refId: 'drill-math-prob-stats-metrics',
      kind: 'practice-drill',
      titleVi: 'Bài bù Toán ngắn (30p): Xác suất có điều kiện, Phương sai, Precision/Recall & Sai lầm p-value',
      minutes: 30,
    },
    workedSummaryVi:
      'Ví dụ số nhỏ: Tính bảng nhầm lẫn 2x2 trên tập lệch 98:2 (Precision vs Recall vs Accuracy) và phân biệt khoảng tin cậy 95% với lỗi peeking trong A/B test.',
    recheckQuestionId: 'math-mc-stats-1',
  },
};

export interface MathReadinessEvaluation {
  stageScores: Record<MathSubStageId, number>;
  stagePassed: Record<MathSubStageId, boolean>;
  stageAnsweredCounts: Record<MathSubStageId, number>;
  requiredRemedials: MathStageRemedialSpec[];
  canFastTrackTheory: Record<MathSubStageId, boolean>;
}

const ALL_MATH_STAGES: readonly MathSubStageId[] = [
  'MATH_LINALG',
  'MATH_CALCULUS',
  'MATH_PROB_STATS',
];

function stripPartSuffix(refId: string): string {
  return refId.split('__part')[0] ?? refId;
}

export function isMathMicroCheckAnswered(raw: unknown): raw is number | string {
  if (raw === null || raw === undefined || typeof raw === 'boolean') return false;
  if (typeof raw === 'number') return Number.isFinite(raw);
  if (typeof raw === 'string') return raw.trim().length > 0;
  return false;
}

export function sanitizeMathMicroCheckAnswers(
  rawAnswers?: Record<string, unknown> | null,
): Record<string, number | string> {
  if (!rawAnswers) return {};
  const validIds = new Set(MATH_STAGE_MICRO_CHECKS.map((item) => item.id));
  const cleaned: Record<string, number | string> = {};
  for (const [key, value] of Object.entries(rawAnswers)) {
    if (!validIds.has(key) || !isMathMicroCheckAnswered(value)) continue;
    cleaned[key] = typeof value === 'string' ? value.trim() : value;
  }
  return cleaned;
}

function isMathItemCorrect(item: MathMicroCheckItem, raw: number | string): boolean {
  if (item.type === 'SINGLE_CHOICE') {
    const parsed = typeof raw === 'number' ? raw : Number(raw.trim());
    return Number.isInteger(parsed) && parsed === item.correctIndex;
  }
  const normalized = typeof raw === 'number' ? raw : Number(raw.trim().replace(',', '.'));
  return (
    Number.isFinite(normalized) &&
    item.numericAnswer !== undefined &&
    Math.abs(normalized - item.numericAnswer) <= (item.numericTolerance ?? 0)
  );
}

function toPublicMathPrompt(item: MathMicroCheckItem): PublicMathMicroCheckPrompt {
  const meta = MATH_STAGE_METADATA[item.stage];
  return {
    id: item.id,
    stage: item.stage,
    stageTitleVi: meta.titleVi,
    stageSubtitleVi: meta.subtitleVi,
    relevantForDataAnalyst: meta.relevantPaths.includes('DATA_ANALYST'),
    promptVi: item.promptVi,
    type: item.type,
    ...(item.optionsVi ? { optionsVi: [...item.optionsVi] } : {}),
    targetPhaseIds: [...item.targetPhaseIds],
  };
}

/**
 * Returns the 6 math micro-check prompts across 3 stages WITHOUT answer keys or explanations
 * so the UI never leaks solutions before the learner submits an answer.
 */
export function getPublicMathMicroChecks(options?: {
  onlyRelevantForPath?: LearningPath;
}): PublicMathMicroCheckPrompt[] {
  const filterPath = options?.onlyRelevantForPath;
  return MATH_STAGE_MICRO_CHECKS.filter((item) =>
    filterPath ? MATH_STAGE_METADATA[item.stage].relevantPaths.includes(filterPath) : true,
  ).map(toPublicMathPrompt);
}

/**
 * Grades a single math micro-check item safely:
 * - Unanswered (`undefined`, `null`, `""`, whitespace) => `{ answered: false, correct: null, explanationVi: null }`
 *   (NEVER treats unanswered as wrong, and NEVER leaks `explanationVi` before answering!)
 * - Answered => `{ answered: true, correct: boolean, explanationVi }`.
 */
export function gradeMathMicroCheckAnswer(
  questionId: string,
  rawAnswer: unknown,
): MathMicroCheckAnswerFeedback {
  const item = MATH_STAGE_MICRO_CHECKS.find((entry) => entry.id === questionId);
  if (!item) {
    throw new Error(`Không tìm thấy câu hỏi kiểm tra toán: ${questionId}`);
  }
  if (!isMathMicroCheckAnswered(rawAnswer)) {
    return {
      questionId: item.id,
      stage: item.stage,
      answered: false,
      correct: null,
      explanationVi: null,
    };
  }
  return {
    questionId: item.id,
    stage: item.stage,
    answered: true,
    correct: isMathItemCorrect(item, rawAnswer),
    explanationVi: item.explanationVi,
  };
}

export function gradeAllMathMicroChecks(
  answers?: Record<string, unknown> | null,
): Record<string, MathMicroCheckAnswerFeedback> {
  const out: Record<string, MathMicroCheckAnswerFeedback> = {};
  for (const item of MATH_STAGE_MICRO_CHECKS) {
    out[item.id] = gradeMathMicroCheckAnswer(item.id, answers?.[item.id]);
  }
  return out;
}

export function isMathRemedialDrillRefId(refId: string): boolean {
  const baseId = stripPartSuffix(refId);
  return Object.values(MATH_STAGE_REMEDIALS).some((spec) => spec.activity.refId === baseId);
}

/**
 * Looks up a math remedial drill (`drill-math-linalg`, `drill-math-calculus-grad`, `drill-math-prob-stats-metrics`)
 * with its worked summary, stage metadata, anchor lesson link, and non-leaking self-check recheck prompt.
 */
export function getMathRemedialDrillByRefId(
  refId: string,
  options?: { learningPath?: LearningPath },
): PublicMathRemedialDrillView | null {
  const baseId = stripPartSuffix(refId);
  const spec = Object.values(MATH_STAGE_REMEDIALS).find((entry) => entry.activity.refId === baseId);
  if (!spec) return null;

  const meta = MATH_STAGE_METADATA[spec.stage];
  const recheckItem =
    MATH_STAGE_MICRO_CHECKS.find((entry) => entry.id === spec.recheckQuestionId) ??
    MATH_STAGE_MICRO_CHECKS.find((entry) => entry.stage === spec.stage)!;
  const stageQuestions = MATH_STAGE_MICRO_CHECKS.filter((entry) => entry.stage === spec.stage).map(
    toPublicMathPrompt,
  );
  const useDaAnchor = options?.learningPath === 'DATA_ANALYST' && Boolean(spec.daAfterRefId);
  const anchorLessonId = useDaAnchor ? spec.daAfterRefId! : spec.afterRefId;

  return {
    refId: spec.activity.refId,
    stage: spec.stage,
    stageTitleVi: meta.titleVi,
    stageSubtitleVi: meta.subtitleVi,
    relevantForDataAnalyst: meta.relevantPaths.includes('DATA_ANALYST'),
    titleVi: spec.activity.titleVi,
    minutes: spec.activity.minutes,
    workedSummaryVi: spec.workedSummaryVi,
    anchorLessonId,
    anchorLessonHref: `/learn/${anchorLessonId}`,
    recheckQuestion: toPublicMathPrompt(recheckItem),
    stageQuestions,
  };
}

export function listMathRemedialDrills(options?: {
  learningPath?: LearningPath;
}): PublicMathRemedialDrillView[] {
  const activePath = options?.learningPath;
  return ALL_MATH_STAGES.filter((stage) =>
    activePath ? MATH_STAGE_METADATA[stage].relevantPaths.includes(activePath) : true,
  )
    .map((stage) =>
      getMathRemedialDrillByRefId(MATH_STAGE_REMEDIALS[stage].activity.refId, {
        learningPath: activePath,
      }),
    )
    .filter((item): item is PublicMathRemedialDrillView => item !== null);
}

/**
 * Evaluates targeted math readiness per stage from explicit micro-check answers and/or diagnostic D5/D6 results:
 * - Blank / whitespace / null / undefined answers are strictly treated as UNANSWERED (never graded as wrong 0).
 * - Evaluation is isolated per stage so answering 1 stage never penalizes an unanswered stage.
 * - Unanswered stages do NOT trigger micro-check remedials (unless diagnostic D5/D6 < 0.5) and do NOT
 *   auto-grant `canFastTrackTheory` (unless diagnostic D5/D6 >= 0.85).
 * - When `learningPath === 'DATA_ANALYST'` is specified, `requiredRemedials` only includes `MATH_PROB_STATS`.
 */
export function evaluateMathStageReadiness(options: {
  diagnostic?: DiagnosticResult | null;
  microCheckAnswers?: Record<string, unknown>;
  passThreshold?: number;
  learningPath?: LearningPath;
}): MathReadinessEvaluation {
  const threshold = options.passThreshold ?? 0.75;
  const answers = options.microCheckAnswers;
  const diag = options.diagnostic ?? null;

  const stageScores: Record<MathSubStageId, number> = {
    MATH_LINALG: 0.75,
    MATH_CALCULUS: 0.75,
    MATH_PROB_STATS: 0.75,
  };
  const stagePassed: Record<MathSubStageId, boolean> = {
    MATH_LINALG: true,
    MATH_CALCULUS: true,
    MATH_PROB_STATS: true,
  };
  const stageAnsweredCounts: Record<MathSubStageId, number> = {
    MATH_LINALG: 0,
    MATH_CALCULUS: 0,
    MATH_PROB_STATS: 0,
  };
  const canFastTrackTheory: Record<MathSubStageId, boolean> = {
    MATH_LINALG: false,
    MATH_CALCULUS: false,
    MATH_PROB_STATS: false,
  };

  for (const stage of ALL_MATH_STAGES) {
    const items = MATH_STAGE_MICRO_CHECKS.filter((item) => item.stage === stage);
    let earned = 0;
    let answeredCount = 0;

    if (answers) {
      for (const item of items) {
        const raw = answers[item.id];
        if (!isMathMicroCheckAnswered(raw)) continue;
        answeredCount += 1;
        if (isMathItemCorrect(item, raw)) {
          earned += 1;
        }
      }
    }
    stageAnsweredCounts[stage] = answeredCount;

    if (answeredCount > 0 && items.length > 0) {
      if (answeredCount === items.length) {
        const fullScore = Number((earned / items.length).toFixed(2));
        stageScores[stage] = fullScore;
        stagePassed[stage] = fullScore >= threshold;
        canFastTrackTheory[stage] = fullScore >= 0.85;
      } else if (earned < answeredCount) {
        // Explicitly answered item in this stage was wrong -> requires targeted remedial
        const partialScore = Number((earned / items.length).toFixed(2));
        stageScores[stage] = partialScore;
        stagePassed[stage] = false;
        canFastTrackTheory[stage] = false;
      } else {
        // Partial stage where answered item(s) are right and remaining item is unanswered:
        // do NOT treat unanswered item as wrong, and do NOT grant fast-track mastery until all items in stage are answered.
        const diagScore = diag
          ? stage === 'MATH_PROB_STATS'
            ? Number(
                (
                  ((diag.domainScores.D5_MATH_AI ?? 0) +
                    (diag.domainScores.D6_ML_HYGIENE ?? diag.domainScores.D5_MATH_AI ?? 0)) /
                  2
                ).toFixed(2),
              )
            : (diag.domainScores.D5_MATH_AI ?? 0)
          : 0.75;
        stageScores[stage] = Math.min(0.75, Math.max(0.5, diagScore));
        stagePassed[stage] = diag ? diagScore >= 0.5 : true;
        canFastTrackTheory[stage] = false;
      }
    } else if (diag) {
      const d5 = diag.domainScores.D5_MATH_AI ?? 0;
      const d6 = diag.domainScores.D6_ML_HYGIENE ?? d5;
      const derived =
        stage === 'MATH_PROB_STATS' ? Number(((d5 + d6) / 2).toFixed(2)) : d5;
      stageScores[stage] = derived;
      stagePassed[stage] = derived >= 0.5;
      canFastTrackTheory[stage] = derived >= 0.85;
    } else {
      stageScores[stage] = 0.75;
      stagePassed[stage] = true;
      canFastTrackTheory[stage] = false;
    }
  }

  const requiredRemedials = ALL_MATH_STAGES.filter((stage) => {
    if (stageAnsweredCounts[stage] === 0) return false;
    if (stagePassed[stage]) return false;
    if (options.learningPath === 'DATA_ANALYST') {
      return stage === 'MATH_PROB_STATS';
    }
    return true;
  }).map((stage) => MATH_STAGE_REMEDIALS[stage]);

  return {
    stageScores,
    stagePassed,
    stageAnsweredCounts,
    requiredRemedials,
    canFastTrackTheory,
  };
}
