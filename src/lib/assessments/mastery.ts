import type {
  AssessmentResult,
  CodingAttempt,
  ExerciseInteractionState,
  LessonProgress,
  MasteryState,
  ReviewSchedule,
  SkillEvidence,
} from '@/types/domain';
import type {
  AssessmentQuestionSpec,
  AssessmentSpec,
} from '@/lib/content/curriculum';

export interface EvaluatedQuestionDetail {
  questionId: string;
  domain: string;
  correct: boolean;
  earnedPoints: number;
  possiblePoints: number;
  explanationVi: string;
}

export interface GradedAssessmentOutcome {
  score: number;
  passed: boolean;
  codeDebugPassedCount: number;
  codeDebugTotal: number;
  codeDebugGateFailed: boolean;
  domainBreakdown: Record<string, number>;
  details: EvaluatedQuestionDetail[];
}

export type ExerciseStateMasteryInput = Pick<
  ExerciseInteractionState,
  'exerciseId' | 'maxHintLevelRevealed' | 'usedSolutionReveal' | 'wrongChoiceAttempts' | 'updatedAt'
> & {
  lessonId?: string;
};

export const MAX_SM2_INTERVAL_DAYS = 180;
export const MASTERY_RECOVERY_COOLDOWN_MS = 15 * 60 * 1000;
export const SM2_LAPSE_DOUBLE_TAP_GUARD_MS = 10_000;

const VIETNAM_UTC_OFFSET_MS = 7 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

export function getVietnamStudyDayIndex(ms: number): number {
  const safeMs = Number.isFinite(ms) ? ms : Date.now();
  return Math.floor((safeMs + VIETNAM_UTC_OFFSET_MS) / DAY_MS);
}

export function getVietnamStudyDayStartUtcMs(vnDayIndex: number): number {
  return vnDayIndex * DAY_MS - VIETNAM_UTC_OFFSET_MS;
}

export function parseSm2DueMs(dueAt: string): number {
  if (typeof dueAt !== 'string' || dueAt.trim().length === 0) {
    return Number.POSITIVE_INFINITY;
  }
  const ms = Date.parse(dueAt);
  return Number.isFinite(ms) ? ms : Number.POSITIVE_INFINITY;
}

export function isSm2ScheduleDue(
  dueAt: string,
  nowDate: Date | number | string = new Date(),
): boolean {
  const rawNowMs =
    typeof nowDate === 'number'
      ? nowDate
      : nowDate instanceof Date
        ? nowDate.getTime()
        : Date.parse(String(nowDate));
  const nowMs = Number.isFinite(rawNowMs) ? rawNowMs : Date.now();
  return parseSm2DueMs(dueAt) <= nowMs;
}

const RUBRIC_STOPWORDS = new Set([
  'the', 'and', 'for', 'with', 'from', 'that', 'this', 'when', 'only', 'not',
  'is', 'in', 'on', 'to', 'of', 'by', 'as', 'at', 'or', 'an', 'be', 'it',
  'are', 'was', 'were', 'can', 'will', 'should', 'would', 'must', 'into', 'over',
  'also', 'have', 'has', 'had', 'our', 'your', 'their', 'than', 'then',
  'nêu', 'rõ', 'giải', 'thích', 'của', 'với', 'cho', 'tại', 'khi', 'nên', 'để',
  'vào', 'như', 'cần', 'các', 'một', 'là', 'và', 'hay', 'hoặc', 'bị', 'trên',
  'dưới', 'làm', 'giúp', 'trong', 'không', 'khiến', 'chỉ', 'được', 'theo', 'bằng',
  'giữa', 'còn', 'nếu', 'thì', 'mà', 'qua', 'về', 'sau', 'trước', 'những', 'đây',
  'mỗi', 'câu', 'bài', 'viết', 'chúng', 'tôi', 'bạn', 'đều', 'hãy', 'có', 'ít',
  'nhất', 'tiếng', 'việt', 'anh', 'ngắn', 'gọn', 'chuẩn', 'xác', 'cụ', 'thể',
  'hậu', 'quả', 'kết', 'tính', 'tập', 'giá', 'trị', 'phần', 'tử', 'đối', 'tượng',
]);

const VI_REASONING_MARKERS = [
  'vì', 'nên', 'do', 'bởi', 'dẫn', 'làm', 'tránh', 'giúp', 'khác', 'ngăn', 'chỉ',
  'thay', 'nếu', 'cần', 'gây', 'giảm', 'tăng', 'mất', 'rò', 'sai', 'đúng', 'nhờ',
  'suy', 'khiến', 'còn',
];

const EN_REASONING_AND_ACTION_MARKERS = [
  'because', 'therefore', 'since', 'thus', 'hence', 'prevents', 'prevent', 'avoids',
  'avoid', 'ensures', 'ensure', 'causes', 'cause', 'leads', 'whereas', 'while',
  'instead', 'otherwise', 'by', 'reduced', 'reducing', 'improved', 'improving',
  'enabled', 'enabling', 'achieved', 'achieving', 'maintaining', 'maintained',
  'switched', 'switching', 'applied', 'applying', 'added', 'adding', 'quantized',
  'quantizing', 'chunked', 'chunking', 'cached', 'caching', 'filtered', 'filtering',
  'capped', 'capping', 'lowered', 'lowering', 'cut', 'aggregated', 'aggregating',
  'reconciled', 'reconciling', 'deduplicated', 'deduplicating',
];

const ENGLISH_CONSTRAINT_TOKENS = new Set([
  'vram', 'gb', 'mb', 'ram', 'oom', 'leakage', 'latency', 'p95', 'imbalance',
  'imbalanced', 'overfitting', 'overfit', 'underfitting', 'memory', 'batch',
  'constraint', 'bottleneck', 'gpu', 'cpu', 'precision', 'recall', 'fp16', 'amp',
  'int8', 'drift', 'noise', 'skew', 'hallucination', 'context', 'throughput',
  'grain', 'refund', 'refunds', 'cohort', 'retention', 'kpi', 'dax', 'peeking',
]);

// Academically safe nonsense/placeholder tokens (NEVER include alpha, beta, gamma, delta, epsilon, def)
const FILLER_NONSENSE_TOKENS = new Set([
  'xyz', 'abc', 'foo', 'bar', 'baz', 'qux', 'asdf', 'qwerty', 'zxcv', 'lorem', 'ipsum', 'blah',
]);

const ALWAYS_MISCONCEPTION_PATTERNS: RegExp[] = [
  /không\s+cần\s+(?:dùng\s+|kiểm\s+tra\s+)?`?(?:lr\s+)?is\s+none`?/i,
];

const CLAUSE_SPLIT_RE =
  /(?:[.!?\n;]+|,(?!\d)|(?<![\p{L}\p{N}_])(?:nhưng|mà|ngược\s+lại|tuy\s+nhiên|đồng\s+thời|thay\s+vì|whereas|while|instead|however|but)(?![\p{L}\p{N}_]))/giu;

const NEGATION_ACTION_HEAD_RE =
  /(?<![\p{L}\p{N}_])(?:tuyệt\s+đối\s+không|không\s+(?:bao\s+giờ|cần(?:\s+phải)?|được(?:\s+phép)?|nên|phải|thể|hề)?|chẳng(?:\s+(?:nên|cần|được|phải))?|đừng|cấm|bỏ\s+qua|never|do\s+not|don't|should\s+not|shouldn't|must\s+not|mustn't|avoid(?:\s+using)?|skip(?:\s+using)?|without(?:\s+using)?|instead\s+of)(?:\s+(?:dùng|sử\s+dụng|gọi|bật|giữ|lưu|tính|chia|tách|kiểm\s+tra|đặt|làm|áp\s+dụng|chạy|viết|lượng\s+tử\s+hóa|đóng\s+băng|cập\s+nhật|xếp\s+hạng|phân\s+loại|phân\s+biệt|cộng|trừ|chuyển|fit|use|using|call|calling|enable|enabling|apply|applying|check|checking|fit|fitting|save|saving|quantize|quantizing))?/giu;

const INHERENTLY_NEGATIVE_CLUSTER_CUE_RE =
  /(?:không\s+bật|tránh|rò\s+rỉ|leakage|sai\s+lệch|lạc\s+quan|không\s+âm|không\s+tối\s+ưu|không\s+hỗ\s+trợ|bỏ\s+qua|cũ|lỗi\s+thời|cherry-picking|peeking|dừng\s+sớm|trọng\s+số\s+âm|fan-out|oom|tràn|paradox|nghịch\s+lý)/iu;

const DEGRADED_ENGLISH_OUTCOME_RE =
  /\b(?:degraded|worsened|increased\s+vram|dropped\s+to\s+0|10%\s*f1|16\s*gb\s+oom)\b/i;

function hasDegradedEnglishOutcome(text: string): boolean {
  if (DEGRADED_ENGLISH_OUTCOME_RE.test(text)) {
    return true;
  }
  const clauses = text
    .split(/[,;.\n!?]+/)
    .map((c) => c.trim())
    .filter(Boolean);
  for (const clause of clauses) {
    if (
      /\bcaused\s+oom\b/i.test(clause) &&
      !/^(?:because|since|when|while|although|before)\b/i.test(clause)
    ) {
      return true;
    }
  }
  return false;
}

const VIETNAMESE_GLUE_VERBS = new Set([
  'là', 'và', 'với', 'cho', 'khi', 'nên', 'cần', 'phải', 'giúp', 'tránh', 'ngăn',
  'làm', 'gây', 'dẫn', 'bởi', 'vì', 'nếu', 'thì', 'mà', 'còn', 'hoặc', 'hay',
  'trong', 'trên', 'dưới', 'của', 'tại', 'vào', 'qua', 'theo', 'từ', 'đến', 'sang',
  'được', 'bị', 'chỉ', 'đều', 'cùng', 'gồm', 'có', 'dùng', 'gọi', 'lưu', 'tính',
  'chia', 'tách', 'chạy', 'bật', 'tắt', 'giữ', 'đảm', 'bảo', 'kiểm', 'tra', 'tạo',
  'sinh', 'giảm', 'tăng', 'mất', 'sai', 'đúng', 'nhờ', 'nhằm', 'để', 'bằng', 'hơn',
  'nhất', 'không', 'chưa', 'chứ', 'thay', 'tức', 'sau', 'trước', 'lúc', 'như',
  'the', 'and', 'for', 'with', 'from', 'that', 'this', 'when', 'only', 'is', 'are',
  'to', 'of', 'by', 'as', 'in', 'on', 'before', 'after', 'instead', 'while', 'which',
  'helps', 'prevents', 'avoids', 'ensures', 'causes', 'reduces', 'keeps', 'sets',
  'using', 'use', 'call', 'save', 'compute', 'fit', 'split', 'check',
]);

function isTokenOrSymbolNegatedInClauses(normalizedAnswer: string, probe: string): boolean {
  const clauses = normalizedAnswer
    .split(CLAUSE_SPLIT_RE)
    .map((c) => c.trim())
    .filter(Boolean);
  let matchedAnyClause = false;
  let hasAffirmativeClause = false;

  for (const clause of clauses) {
    const idx = clause.indexOf(probe);
    if (idx === -1) continue;
    matchedAnyClause = true;
    const prefixStart = Math.max(0, idx - 65);
    const localPrefix = clause.slice(prefixStart, idx);
    let lastNegEnd = -1;
    let m: RegExpExecArray | null;
    NEGATION_ACTION_HEAD_RE.lastIndex = 0;
    while ((m = NEGATION_ACTION_HEAD_RE.exec(localPrefix)) !== null) {
      lastNegEnd = m.index + m[0].length;
    }
    const afterNeg = lastNegEnd >= 0 ? localPrefix.slice(lastNegEnd) : '';
    const isLocallyNegated =
      lastNegEnd >= 0 && afterNeg.length <= 42 && !/[,:]/.test(afterNeg);
    if (!isLocallyNegated) {
      hasAffirmativeClause = true;
    }
  }

  return matchedAnyClause && !hasAffirmativeClause;
}

const VIETNAMESE_CLAUSE_HEADS = new Set([
  'là', 'và', 'với', 'cho', 'khi', 'nên', 'cần', 'phải', 'giúp', 'tránh', 'ngăn',
  'làm', 'gây', 'dẫn', 'bởi', 'vì', 'nếu', 'thì', 'mà', 'còn', 'hoặc', 'hay',
  'trong', 'trên', 'dưới', 'của', 'tại', 'vào', 'qua', 'theo', 'từ', 'đến', 'sang',
  'được', 'bị', 'chỉ', 'đều', 'cùng', 'gồm', 'có', 'dùng', 'gọi', 'lưu', 'tính',
  'chia', 'tách', 'chạy', 'bật', 'tắt', 'giữ', 'đảm', 'bảo', 'kiểm', 'tra', 'tạo',
  'sinh', 'giảm', 'tăng', 'mất', 'sai', 'đúng', 'nhờ', 'nhằm', 'để', 'bằng', 'hơn',
  'nhất', 'không', 'chưa', 'chứ', 'thay', 'tức', 'sau', 'trước', 'lúc', 'như',
]);

function hasSemanticClauseStructure(words: string[], checklistTokens: Set<string>): boolean {
  const proseGlueCount = words.filter((w) => VIETNAMESE_GLUE_VERBS.has(w)).length;
  const viProseGlueCount = words.filter(
    (w) => VIETNAMESE_CLAUSE_HEADS.has(w) && !checklistTokens.has(w),
  ).length;
  const nonChecklistWords = words.filter(
    (w) => !checklistTokens.has(w) && !RUBRIC_STOPWORDS.has(w) && !/^\d+(?:\.\d+)?$/.test(w),
  );
  if (proseGlueCount < 4) return false;
  if (viProseGlueCount < 2 && nonChecklistWords.length < 6) return false;
  const rawChecklistOnlyCount = words.filter(
    (w) => !VIETNAMESE_GLUE_VERBS.has(w) && checklistTokens.has(w),
  ).length;
  if (words.length >= 10 && rawChecklistOnlyCount / words.length > 0.65 && proseGlueCount < 5) {
    return false;
  }
  const hasAnyVietnameseVerbOrPreposition = words.some(
    (w) =>
      [
        'giúp', 'tránh', 'ngăn', 'gây', 'dẫn', 'làm', 'phải', 'cần', 'nên',
        'khiến', 'do', 'bởi', 'nếu', 'thì', 'để', 'nhằm', 'nhờ',
      ].includes(w) && !checklistTokens.has(w),
  );
  if (!hasAnyVietnameseVerbOrPreposition && proseGlueCount < 6) return false;
  return true;
}

const POSITIVE_ENDORSEMENT_TAIL =
  '(?:giúp|sẽ\\s+giúp|làm\\s+tăng|tốt\\s+hơn|ổn\\s+định(?:\\s+hơn)?|chính\\s+xác(?:\\s+hơn)?|hiệu\\s+quả(?:\\s+hơn)?|an\\s+toàn(?:\\s+hơn)?|tối\\s+ưu(?:\\s+hơn)?|hợp\\s+lý|là\\s+đúng|là\\s+chuẩn|là\\s+đủ|thay\\s+cho|thay\\s+vì\\s+(?:precision|recall|f1|iou|dice))';

const NEGATED_MISCONCEPTION_PATTERNS: RegExp[] = [
  /(?:nên|phải|cần)\s+(?:bật|dùng|áp\s+dụng|chạy)\s+(?:random\s+)?augmentation\s+(?:trên|cho)\s+(?:tập\s+)?(?:val|validation|test)/iu,
  new RegExp(
    `(?:bật|dùng|áp\\s+dụng|chạy)\\s+(?:random\\s+)?augmentation\\s+(?:trên|cho)\\s+(?:tập\\s+)?(?:val|validation|test)[^.!?\\n;,()]{0,50}${POSITIVE_ENDORSEMENT_TAIL}`,
    'iu',
  ),
  /\b(?:should|must)\s+(?:enable|use|apply|run)\s+(?:random\s+)?augmentation\s+(?:on|to|for)\s+(?:the\s+)?(?:val|validation|test)\b/i,
  /(?:nên|phải|cần)\s+gọi\s+`?model\.train\(\)`?\s+khi\s+(?:đánh\s+giá|suy\s+luận|kiểm\s+thử|test|eval)/iu,
  new RegExp(
    `(?:gọi|giữ|bật)\\s+\`?model\\.train\\(\\)\`?\\s+(?:khi|lúc|trong)\\s+(?:đánh\\s+giá|suy\\s+luận|kiểm\\s+thử|test|eval|val|validation)[^.!?\\n;,()]{0,50}${POSITIVE_ENDORSEMENT_TAIL}`,
    'iu',
  ),
  /\b(?:should|must|always)\s+call\s+`?model\.train\(\)`?\s+during\s+(?:eval|evaluation|inference|testing|test)\b/i,
  /(?:nên|phải|cần)\s+fit\s+(?:scaler|standardscaler|minmaxscaler|imputer)[^.!?\n]{0,40}trước\s+khi\s+(?:split|chia)/iu,
  /(?:nên|phải|cần)\s+tính\s+`?(?:mean(?:\s+và\s+std|\/std)?|std)`?\s+trên\s+(?:toàn\s+bộ|cả\s+bộ|cả\s+tập)[^.!?\n]{0,40}trước\s+khi\s+(?:split|chia)/iu,
  /\b(?:should|must)\s+fit\s+(?:the\s+)?(?:scaler|standardscaler|imputer)\s+(?:on\s+all|before\s+split)/i,
  /`?if\s+not\s+lr`?\s+(?:an\s+toàn\s+hơn|tốt\s+hơn)\s+`?(?:if\s+lr\s+)?is\s+none`?/iu,
  /(?:fit\s+(?:scaler|standardscaler|minmaxscaler|imputer)|tính\s+`?(?:mean(?:\s+và\s+std|\/std)?|std)`?)[^.!?\n]{0,60}(?:rồi\s+mới|sau\s+đó\s+mới)\s+(?:split|chia)/iu,
  /(?:nên|phải|cần)\s+(?:giữ|bật|dùng)\s+`?model\.train\(\)`?[^.!?\n]{0,50}(?:khi|lúc|trong|cho|ở|tại)\s+(?:đánh\s+giá|suy\s+luận|kiểm\s+thử|test|eval|val|validation)/iu,
  /(?:khi|lúc|trong)\s+(?:đánh\s+giá|suy\s+luận|kiểm\s+thử|test|eval|val|validation)(?:(?!(?<![\p{L}\p{N}_])(?:không|tránh|đừng|cấm|chưa|chẳng)(?![\p{L}\p{N}_]))[^.!?\n]){0,30}(?:nên|phải|cần)\s+(?:giữ|bật|dùng)\s+`?model\.train\(\)`?/iu,
  /(?:nên|phải|cần|chỉ\s+cần)\s+dùng\s+(?:chỉ\s+số\s+)?accuracy\s+(?:cho|trên|làm\s+thước\s+đo\s+chính\s+cho)\s+(?:tập\s+|bài\s+toán\s+)?(?:dữ\s+liệu\s+)?(?:lệch|mất\s+cân\s+bằng|99\s*:\s*1|lỗi\s+bề\s+mặt)/iu,
  new RegExp(
    `dùng\\s+(?:chỉ\\s+số\\s+)?accuracy\\s+(?:cho|trên|làm\\s+thước\\s+đo\\s+chính(?:\\s+cho)?)\\s+(?:tập\\s+|bài\\s+toán\\s+)?(?:dữ\\s+liệu\\s+)?(?:lệch|mất\\s+cân\\s+bằng|99\\s*:\\s*1|lỗi\\s+bề\\s+mặt)[^.!?\\n;,()]{0,45}${POSITIVE_ENDORSEMENT_TAIL}`,
    'iu',
  ),
  /(?:nên|phải|cần)\s+(?:cộng(?:\s+thêm)?|nhân)\s+`?max\s*\(\s*logits\s*\)`?\s+trước\s+khi\s+(?:lấy\s+)?`?exp/iu,
  new RegExp(
    `(?:cộng(?:\\s+thêm)?|nhân)\\s+\`?max\\s*\\(\\s*logits\\s*\\)\`?\\s+trước\\s+khi\\s+(?:lấy\\s+)?\`?exp[^.!?\\n;,()]{0,45}${POSITIVE_ENDORSEMENT_TAIL}`,
    'iu',
  ),
  /(?:nên|phải|cần)\s+bỏ\s+qua\s+`?(?:optimizer\.)?zero_grad\s*\(\s*\)`?/iu,
  new RegExp(
    `bỏ\\s+qua\\s+\`?(?:optimizer\\.)?zero_grad\\s*\\(\\s*\\)\`?[^.!?\\n;,()]{0,45}${POSITIVE_ENDORSEMENT_TAIL}`,
    'iu',
  ),
  /autograd\s+tự\s+động\s+(?:xóa|reset|làm\s+sạch)\s+`?\.?grad`?\s+(?:sau\s+)?mỗi\s+(?:bước|vòng|lần)/iu,
  /(?:nên|phải|cần)\s+đặt\s+ngưỡng\s+(?:cứng\s+)?`?cosine\s*>=\s*0\.8`?\s+cho\s+(?:tìm\s+kiếm\s+)?(?:clip|text-to-image)/iu,
  new RegExp(
    `đặt\\s+ngưỡng\\s+(?:cứng\\s+)?\`?cosine\\s*>=\\s*0\\.8\`?\\s+cho\\s+(?:tìm\\s+kiếm\\s+)?(?:clip|text-to-image)[^.!?\\n;,()]{0,45}${POSITIVE_ENDORSEMENT_TAIL}`,
    'iu',
  ),
  /indirect\s+prompt\s+injection\s+là\s+(?:câu\s+lệnh\s+|chỉ\s+thị\s+)?do\s+người\s+dùng\s+(?:gõ|nhập)\s+trực\s+tiếp/iu,
  /(?:qlora\s+(?:cập\s+nhật|tính\s+gradient\s+cho)\s+toàn\s+bộ\s+(?:trọng\s+số|tham\s+số)|full\s+fine-tuning\s+tốn\s+ít\s+vram\s+hơn\s+qlora)/iu,
  /(?:nên|phải|cần|chỉ\s+cần)\s+dùng\s+pixel\s+accuracy\s+làm\s+thước\s+đo\s+chính/iu,
  new RegExp(
    `dùng\\s+pixel\\s+accuracy\\s+làm\\s+thước\\s+đo\\s+chính[^.!?\\n;,()]{0,55}${POSITIVE_ENDORSEMENT_TAIL}`,
    'iu',
  ),
  /(?:chỉ(?:\s+cần)?|nên)\s+(?:chọn|khoe)\s+(?:2|hai|vài)\s+(?:bức\s+)?ảnh\s+dự\s+đoán\s+đẹp\s+là\s+đủ/iu,
  /dijkstra\s+(?:luôn\s+tối\s+ưu|chạy\s+đúng|hoạt\s+động\s+đúng)\s+(?:với|trên|ngay\s+cả\s+khi\s+có)\s+(?:đồ\s+thị\s+có\s+)?(?:cạnh\s+)?trọng\s+số\s+âm/iu,
  /(?:nên|cứ|chỉ\s+cần)\s+join\s+(?:trực\s+tiếp\s+)?`?orders`?\s+(?:với|và)\s+`?order_items`?\s+rồi\s+(?:tính\s+|lấy\s+)?`?sum\s*\(\s*(?:orders\.)?total_amount\s*\)`?/iu,
  /(?:nên|cứ|phải)\s+dừng\s+sớm\s+(?:thí\s+nghiệm\s+|thử\s+nghiệm\s+)?a\/b(?:\s+test(?:ing)?)?\s+ngay\s+khi\s+(?:thấy\s+)?`?p(?:-value)?\s*<\s*0\.05`?/iu,
  /never\s+(?:use|used|call|called|fit|fitted|enable|enabled|apply|applied)\s+(?:fp16|amp|is\s+none|model\.eval|zero_grad|standardscaler|cte)/iu,
  /(?:never|không(?:\s+được)?|tuyệt\s+đối\s+không)\s+(?:tính|fit)\s+[^.!?\n]{0,35}(?:trên\s+|on\s+)train\b/iu,
  /(?:nên|phải|cần|fit)\s+(?:mean(?:\s+và\s+std|\/std)?|std|scaler|standardscaler)?[^.!?\n]{0,35}(?:trực\s+tiếp\s+)?(?:trên|on)\s+(?:tập\s+)?test\b/iu,
  /(?:coi|là)\s+indirect\s+prompt\s+injection\s+(?:là\s+)?an\s+toàn/iu,
  /(?:chỉ|only)\s+(?:cần\s+)?dùng\s+accuracy\s+thay\s+(?:vì|cho)\s+(?:precision|recall)/iu,
  /(?:cập\s+nhật|huấn\s+luyện)\s+toàn\s+bộ\s+adamw\s+fp32\s+cho\s+mọi\s+tham\s+số\s+thay\s+vì\s+a\s*,\s*b/iu,
  /tuyệt\s+đối\s+không\s+dùng\s+`?is\s+none`?/iu,
  /(?:không|chẳng|đừng|cấm|tuyệt\s+đối\s+không)\s+(?:dùng|sử\s+dụng)\s+(?:tiền\s+tổng\s+hợp\s+)?cte\b/iu,
];

const WARNING_ADVICE_PREFIX_RE =
  /(?:không\s+(?:nên|được(?:\s+phép)?|phải|bao\s+giờ|cần|thể|hề|đúng)|chẳng\s+(?:nên|được|cần|thể)|chứ\s+không(?:\s+(?:phải|nên|được))?|tránh(?:\s+(?:lỗi|việc))?|đừng|cấm|tuyệt\s+đối\s+không|ngộ\s+nhận|sai\s+khi|lỗi\s+khi|sai\s+lầm(?:\s+(?:là|khi|phổ\s+biến\s+là))?|thay\s+vì|never|avoid|don't|do\s+not|should\s+not|shouldn't|must\s+not|mustn't)[^.!?\n;,]{0,45}$/iu;

function hasUnnegatedMisconception(normalizedAnswer: string): boolean {
  for (const pat of ALWAYS_MISCONCEPTION_PATTERNS) {
    if (pat.test(normalizedAnswer)) {
      return true;
    }
  }

  for (const pat of NEGATED_MISCONCEPTION_PATTERNS) {
    const flags = pat.flags.includes('g') ? pat.flags : `${pat.flags}g`;
    const globalRe = new RegExp(pat.source, flags);
    let match: RegExpExecArray | null;
    while ((match = globalRe.exec(normalizedAnswer)) !== null) {
      const matchStart = match.index;
      const beforeMatch = normalizedAnswer.slice(0, matchStart);
      let clauseStart = 0;
      const boundaryRe =
        /[.!?\n;,]|(?<![\p{L}\p{N}_])(?:nhưng|mà|còn|ngược\s+lại|tuy\s+nhiên|đồng\s+thời)(?![\p{L}\p{N}_])|(?<![\p{L}\p{N}_])(?:và|kèm)\s+(?=(?:nên|phải|cần|cứ|luôn|dùng|bật|gọi|giữ|tính|fit|cộng|nhân|đặt|bỏ\s+qua|chỉ|join|dừng)(?![\p{L}\p{N}_]))/giu;
      let bMatch: RegExpExecArray | null;
      while ((bMatch = boundaryRe.exec(normalizedAnswer)) !== null) {
        const endIdx = bMatch.index + bMatch[0].length;
        if (endIdx > matchStart) break;
        clauseStart = endIdx;
      }
      const trimmedPrefix = beforeMatch.slice(clauseStart).trimEnd();
      const isDirectModalNegation =
        /(?<![\p{L}\p{N}_])(?:không|chưa|chẳng|đừng|cấm)$/iu.test(trimmedPrefix) &&
        /^(?:nên|phải|cần|cứ|được|dùng|gọi|bật|giữ|tính|fit|cộng|nhân|đặt|bỏ\s+qua|chọn|khoe|join|dừng)(?![\p{L}\p{N}_])/iu.test(
          match[0],
        );
      const isNegatedByWarning =
        isDirectModalNegation || WARNING_ADVICE_PREFIX_RE.test(trimmedPrefix);
      if (!isNegatedByWarning) {
        return true;
      }
    }
  }

  return false;
}

function extractTokens(text: string): string[] {
  return (
    text
      .toLowerCase()
      .normalize('NFC')
      .match(/[\p{L}\p{N}_.-]+/gu) ?? []
  )
    .map((token) => token.replace(/^[._-]+|[._-]+$/g, ''))
    .filter(Boolean);
}

function extractInlineSymbols(text: string): string[] {
  return Array.from(text.matchAll(/`([^`]+)`/g))
    .map((m) => (m[1] ?? '').toLowerCase().normalize('NFC').trim())
    .filter((sym) => sym.length >= 2);
}

function extractConceptCluster(
  itemText: string,
  promptTokens: Set<string> = new Set(),
  promptSymbols: Set<string> = new Set(),
): {
  tokens: Set<string>;
  symbols: string[];
} {
  const allTokens = extractTokens(itemText).filter(
    (tok) => tok.length >= 2 && !RUBRIC_STOPWORDS.has(tok),
  );
  const nonPromptTokens = allTokens.filter((tok) => !promptTokens.has(tok));
  const allSymbols = extractInlineSymbols(itemText);
  const nonPromptSymbols = allSymbols.filter((sym) => !promptSymbols.has(sym));

  const useNonPromptOnly = nonPromptTokens.length > 0 || nonPromptSymbols.length > 0;
  return {
    tokens: new Set(useNonPromptOnly ? nonPromptTokens : allTokens),
    symbols: useNonPromptOnly ? nonPromptSymbols : allSymbols,
  };
}

/**
 * Deterministic keyword/cluster + causal-reasoning + negation-aware misconception validator
 * for open-ended self-review questions.
 */
export function validateRubricSelfReview(
  answer: unknown,
  question: Pick<AssessmentQuestionSpec, 'rubricChecklistVi' | 'promptMarkdownVi' | 'explanationVi'>,
): boolean {
  if (typeof answer !== 'string') return false;
  const trimmed = answer.trim();
  if (trimmed.length < 40) return false;

  const words = extractTokens(trimmed);
  if (words.length < 7) return false;

  const freq = new Map<string, number>();
  for (const w of words) {
    freq.set(w, (freq.get(w) ?? 0) + 1);
  }
  if (freq.size < 6) return false;

  const maxFreq = Math.max(...freq.values());
  if (maxFreq > Math.ceil(words.length * 0.45)) return false;

  const normalizedAnswer = trimmed.toLowerCase().normalize('NFC');
  if (hasUnnegatedMisconception(normalizedAnswer)) {
    return false;
  }

  const fillerHits = words.filter((w) => FILLER_NONSENSE_TOKENS.has(w)).length;
  if (fillerHits >= 2) {
    return false;
  }

  const compactText = (s: string) =>
    s.toLowerCase().normalize('NFC').replace(/[`*_#>\s.,;:!?()[\]'"-]/g, '');
  const compactAns = compactText(normalizedAnswer);

  const rawPrompt = (question.promptMarkdownVi ?? '').trim();
  const normalizedPrompt = rawPrompt.toLowerCase().normalize('NFC');
  const promptTokens = new Set(extractTokens(rawPrompt));
  const promptSymbols = new Set(extractInlineSymbols(rawPrompt));

  const isMeaningfulSynthesisToken = (w: string): boolean =>
    w.length >= 2 &&
    !/^\d+(?:\.\d+)?$/.test(w) &&
    !/^(.)\1{2,}$/.test(w) &&
    !RUBRIC_STOPWORDS.has(w) &&
    !FILLER_NONSENSE_TOKENS.has(w);

  if (normalizedPrompt.length > 0) {
    const compactPrompt = compactText(normalizedPrompt);
    if (compactAns === compactPrompt || compactPrompt.includes(compactAns)) {
      return false;
    }
    const contentWords = words.filter(isMeaningfulSynthesisToken);
    const novelContentWords = Array.from(
      new Set(contentWords.filter((w) => !promptTokens.has(w))),
    );
    if (novelContentWords.length < 3) {
      return false;
    }
  }

  const checklistItems = (question.rubricChecklistVi ?? []).filter((item) => item.trim().length > 0);
  if (checklistItems.length > 0) {
    const compactAllChecklist = compactText(checklistItems.join(' '));
    if (
      compactAllChecklist.length > 0 &&
      (compactAns === compactAllChecklist || compactAllChecklist.includes(compactAns))
    ) {
      return false;
    }
    for (const item of checklistItems) {
      const compactItem = compactText(item);
      if (compactItem.length > 0 && (compactAns === compactItem || compactItem.includes(compactAns))) {
        return false;
      }
    }
  }

  const answerSet = new Set(words);

  const expectsEnglishWriteup = /viết\s+bằng\s+tiếng\s+anh/i.test(rawPrompt);
  if (expectsEnglishWriteup) {
    const asciiEnglishWords = new Set(
      words.filter(
        (w) =>
          /^[a-z]{4,}$/.test(w) &&
          !/^(.)\1{2,}$/.test(w) &&
          !FILLER_NONSENSE_TOKENS.has(w) &&
          w !== 'problem' &&
          w !== 'constraint' &&
          w !== 'action' &&
          w !== 'quantified' &&
          w !== 'result',
      ),
    );
    if (asciiEnglishWords.size < 6) {
      return false;
    }
    const hasEnglishReasoningOrAction = EN_REASONING_AND_ACTION_MARKERS.some((marker) =>
      answerSet.has(marker),
    );
    const hasConstraint = words.some((w) => ENGLISH_CONSTRAINT_TOKENS.has(w));
    const enFillerHits = words.filter((w) => FILLER_NONSENSE_TOKENS.has(w)).length;
    if (enFillerHits >= 1) {
      return false;
    }
    const hasQuantifiedResult =
      /(?:\b\d+(?:\.\d+)?\s*[%×]|\b\d+(?:\.\d+)?\s*(?:x|gb|mb|ms|s|fps|qps|f1|iou|map|acc|accuracy|recall|precision|epochs?|batches?|samples?)\b)/i.test(
        trimmed,
      ) ||
      /\b(?:f1|iou|acc|accuracy|latency|vram|memory|loss|recall|precision)\s*(?:of|=|:|to|by|at|under|below)?\s*\d+(?:\.\d+)?/i.test(
        trimmed,
      );
    if (hasDegradedEnglishOutcome(trimmed)) {
      return false;
    }
    return hasEnglishReasoningOrAction && hasConstraint && hasQuantifiedResult;
  }

  const matchedReasoning =
    VI_REASONING_MARKERS.some((marker) => answerSet.has(marker)) ||
    EN_REASONING_AND_ACTION_MARKERS.some((marker) => answerSet.has(marker));
  if (!matchedReasoning) return false;

  if (checklistItems.length > 0) {
    const checklistTokens = new Set(checklistItems.flatMap((item) => extractTokens(item)));
    if (!hasSemanticClauseStructure(words, checklistTokens)) {
      return false;
    }
    const ownSynthesisWords = Array.from(
      new Set(
        words.filter(
          (w) =>
            isMeaningfulSynthesisToken(w) &&
            !promptTokens.has(w) &&
            !checklistTokens.has(w),
        ),
      ),
    );
    if (ownSynthesisWords.length < 2) {
      return false;
    }

    const clusters = checklistItems.map((item, idx) => ({
      itemText: item,
      ...extractConceptCluster(item, promptTokens, promptSymbols),
      idx,
    }));
    let coveredClusters = 0;
    for (const cluster of clusters) {
      const clusterExpectsNegative = INHERENTLY_NEGATIVE_CLUSTER_CUE_RE.test(cluster.itemText);
      let clusterHit = false;
      for (const sym of cluster.symbols) {
        if (normalizedAnswer.includes(sym)) {
          if (clusterExpectsNegative || !isTokenOrSymbolNegatedInClauses(normalizedAnswer, sym)) {
            clusterHit = true;
            break;
          }
        }
      }
      if (!clusterHit) {
        let tokenHits = 0;
        let hasTechnicalTokenHit = false;
        for (const tok of cluster.tokens) {
          if (answerSet.has(tok)) {
            const negated = !clusterExpectsNegative && isTokenOrSymbolNegatedInClauses(normalizedAnswer, tok);
            if (negated) {
              continue;
            }
            tokenHits += 1;
            if (/^[a-z][a-z0-9_.-]{3,}$/.test(tok) || /[._0-9-]/.test(tok)) {
              hasTechnicalTokenHit = true;
            }
          }
        }
        clusterHit =
          cluster.tokens.size >= 4
            ? hasTechnicalTokenHit || tokenHits >= 2
            : tokenHits >= 1;
      }
      if (clusterHit) coveredClusters += 1;
    }
    const requiredClusters = Math.min(2, clusters.length);
    return coveredClusters >= requiredClusters;
  }

  const fallback = extractConceptCluster(
    question.explanationVi ?? '',
    promptTokens,
    promptSymbols,
  );
  let fallbackHits = 0;
  for (const tok of fallback.tokens) {
    if (answerSet.has(tok)) fallbackHits += 1;
  }
  return fallbackHits >= 2;
}

/**
 * Evaluates an Assessment (Diagnostic or Mastery Gate) deterministically.
 */
export function gradeAssessmentSubmission(options: {
  assessment: Pick<AssessmentSpec, 'kind' | 'questions' | 'passThreshold'>;
  answers: Record<string, unknown>;
  passedCodeQuestionIds?: string[];
}): GradedAssessmentOutcome {
  const passedCodeIds = new Set(options.passedCodeQuestionIds ?? []);
  const details: EvaluatedQuestionDetail[] = [];
  const domainTotals: Record<string, { earned: number; possible: number }> = {};

  let totalEarned = 0;
  let totalPossible = 0;
  let codeDebugTotal = 0;
  let codeDebugPassedCount = 0;

  for (const q of options.assessment.questions) {
    const possible = q.points ?? 1;
    let correct = false;
    const ans = options.answers[q.id];

    if (q.type === 'SINGLE_CHOICE') {
      correct = typeof ans === 'number' && ans === q.correctIndex;
    } else if (q.type === 'MULTI_SELECT') {
      const expected = [...(q.correctIndices ?? [])].sort((a, b) => a - b);
      const actual = Array.isArray(ans)
        ? [...new Set(ans.filter((n): n is number => typeof n === 'number'))].sort((a, b) => a - b)
        : [];
      correct = expected.length === actual.length && expected.every((v, i) => v === actual[i]);
    } else if (q.type === 'NUMERIC') {
      const normalizedStr =
        typeof ans === 'string' && /^[-+]?\d+,\d+$/.test(ans.trim())
          ? ans.trim().replace(',', '.')
          : typeof ans === 'string'
            ? ans.trim()
            : '';
      const parsed =
        ans === null || ans === undefined || ans === '' || typeof ans === 'boolean'
          ? NaN
          : typeof ans === 'number'
            ? ans
            : normalizedStr === ''
              ? NaN
              : Number(normalizedStr);
      const tol = q.numericTolerance ?? 0;
      correct =
        Number.isFinite(parsed) &&
        q.numericAnswer !== undefined &&
        Math.abs(parsed - q.numericAnswer) <= tol;
    } else if (q.type === 'RUBRIC_SELF_REVIEW') {
      correct = validateRubricSelfReview(ans, q);
    } else if (q.type === 'CODE_DEBUG') {
      codeDebugTotal += 1;
      correct = passedCodeIds.has(q.id);
      if (correct) codeDebugPassedCount += 1;
    }

    const earned = correct ? possible : 0;
    totalEarned += earned;
    totalPossible += possible;

    let bucket = domainTotals[q.domain];
    if (!bucket) {
      bucket = { earned: 0, possible: 0 };
      domainTotals[q.domain] = bucket;
    }
    bucket.earned += earned;
    bucket.possible += possible;

    details.push({
      questionId: q.id,
      domain: q.domain,
      correct,
      earnedPoints: earned,
      possiblePoints: possible,
      explanationVi: q.explanationVi,
    });
  }

  const score = totalPossible > 0 ? Number((totalEarned / totalPossible).toFixed(4)) : 0;
  const codeDebugGateFailed =
    options.assessment.kind === 'MASTERY_GATE' && codeDebugPassedCount < codeDebugTotal;
  const passed = score >= options.assessment.passThreshold && !codeDebugGateFailed;

  const domainBreakdown: Record<string, number> = {};
  for (const [domain, bucket] of Object.entries(domainTotals)) {
    domainBreakdown[domain] =
      bucket.possible > 0 ? Number((bucket.earned / bucket.possible).toFixed(2)) : 0;
  }

  return {
    score,
    passed,
    codeDebugPassedCount,
    codeDebugTotal,
    codeDebugGateFailed,
    domainBreakdown,
    details,
  };
}

export function computeEffectiveLessonExerciseSets(options: {
  attemptsForLesson: readonly CodingAttempt[];
  taintedExerciseIds?: ReadonlySet<string>;
  variantsByOriginal?: Record<string, string[]>;
  requiredExerciseIds?: readonly string[];
  exerciseStates?: readonly ExerciseStateMasteryInput[];
  passedGateAssessment?: boolean;
  recoveryCooldownMs?: number;
}): {
  passedIds: Set<string>;
  independentPassedIds: Set<string>;
} {
  const {
    attemptsForLesson,
    taintedExerciseIds,
    variantsByOriginal = {},
    requiredExerciseIds = [],
    exerciseStates = [],
    passedGateAssessment = false,
    recoveryCooldownMs = MASTERY_RECOVERY_COOLDOWN_MS,
  } = options;

  const stateByExId = new Map<string, ExerciseStateMasteryInput>();
  for (const st of exerciseStates) {
    if (st && typeof st.exerciseId === 'string') {
      stateByExId.set(st.exerciseId, st);
    }
  }

  const allVariantIdsSet = new Set<string>();
  for (const variantIds of Object.values(variantsByOriginal)) {
    for (const vid of variantIds) allVariantIdsSet.add(vid);
  }

  const everTainted = new Set<string>(taintedExerciseIds ?? []);
  const lastTaintMsByEx = new Map<string, number>();

  for (const st of exerciseStates) {
    if (st && (st.usedSolutionReveal || (st.wrongChoiceAttempts ?? 0) > 0)) {
      everTainted.add(st.exerciseId);
      const tMs = Date.parse(st.updatedAt);
      if (Number.isFinite(tMs)) {
        lastTaintMsByEx.set(st.exerciseId, Math.max(lastTaintMsByEx.get(st.exerciseId) ?? -Infinity, tMs));
      }
    }
  }
  for (const a of attemptsForLesson) {
    if (a.usedSolutionReveal) {
      everTainted.add(a.exerciseId);
      const tMs = Date.parse(a.createdAt);
      if (Number.isFinite(tMs)) {
        lastTaintMsByEx.set(a.exerciseId, Math.max(lastTaintMsByEx.get(a.exerciseId) ?? -Infinity, tMs));
      }
    } else if (!a.passed && everTainted.has(a.exerciseId)) {
      const tMs = Date.parse(a.createdAt);
      if (Number.isFinite(tMs)) {
        lastTaintMsByEx.set(a.exerciseId, Math.max(lastTaintMsByEx.get(a.exerciseId) ?? -Infinity, tMs));
      }
    }
  }
  for (const exId of everTainted) {
    if (!lastTaintMsByEx.has(exId)) {
      let earliestMs = Infinity;
      for (const a of attemptsForLesson) {
        if (a.exerciseId !== exId) continue;
        const tMs = Date.parse(a.createdAt);
        if (Number.isFinite(tMs) && tMs < earliestMs) {
          earliestMs = tMs;
        }
      }
      if (Number.isFinite(earliestMs)) {
        lastTaintMsByEx.set(exId, earliestMs);
      }
    }
  }

  const rawPassed = new Set<string>();
  const rawCleanIndependent = new Set<string>();
  const rawCleanNoL5Variant = new Set<string>();

  for (const a of attemptsForLesson) {
    if (!a.passed) continue;
    rawPassed.add(a.exerciseId);
    const isVariant = allVariantIdsSet.has(a.exerciseId);
    const persistedMaxHint = stateByExId.get(a.exerciseId)?.maxHintLevelRevealed ?? 0;
    const effectiveHintLevel = Math.max(a.maxHintLevelUsed ?? 0, isVariant ? persistedMaxHint : 0);

    if (!a.usedSolutionReveal && !everTainted.has(a.exerciseId)) {
      // Variant exercises strictly require <= L4 to count as independent; core exercises allow L1..L5.
      if (!isVariant || effectiveHintLevel <= 4) {
        rawCleanIndependent.add(a.exerciseId);
      }
      if (effectiveHintLevel <= 4) {
        rawCleanNoL5Variant.add(a.exerciseId);
      }
    }
  }

  const passedIds = new Set<string>(rawPassed);
  const independentPassedIds = new Set<string>(rawCleanIndependent);
  const usedCleanVariantIds = new Set<string>();

  // Pass 1: Direct 1-to-1 variant redemption (variantOfExerciseId -> origId)
  for (const [origId, variantIds] of Object.entries(variantsByOriginal)) {
    if (variantIds.some((vid) => rawPassed.has(vid))) {
      passedIds.add(origId);
    }
    if (!independentPassedIds.has(origId)) {
      const cleanVid = variantIds.find(
        (vid) => rawCleanNoL5Variant.has(vid) && !usedCleanVariantIds.has(vid),
      );
      if (cleanVid) {
        independentPassedIds.add(origId);
        usedCleanVariantIds.add(cleanVid);
      }
    }
  }

  // Pass 2: Lesson-level variant redemption — any spare cleanly solved (<= L4, untainted) variant
  // belonging to this lesson can redeem 1 tainted core exercise in the same lesson.
  const spareCleanVariants = Array.from(allVariantIdsSet).filter(
    (vid) => rawCleanNoL5Variant.has(vid) && !usedCleanVariantIds.has(vid),
  );
  const candidateCoreIds =
    requiredExerciseIds.length > 0
      ? Array.from(requiredExerciseIds)
      : Array.from(
          new Set([
            ...Object.keys(variantsByOriginal),
            ...Array.from(passedIds).filter((id) => !allVariantIdsSet.has(id)),
            ...Array.from(everTainted).filter((id) => !allVariantIdsSet.has(id)),
          ]),
        );

  if (spareCleanVariants.length > 0) {
    let spareIdx = 0;
    for (const coreId of candidateCoreIds) {
      if (spareIdx >= spareCleanVariants.length) break;
      if (allVariantIdsSet.has(coreId)) continue;
      if (!independentPassedIds.has(coreId) && (passedIds.has(coreId) || everTainted.has(coreId))) {
        usedCleanVariantIds.add(spareCleanVariants[spareIdx]!);
        spareIdx += 1;
        passedIds.add(coreId);
        independentPassedIds.add(coreId);
      }
    }
  }

  // Pass 3: Overflow Cold-Solve Mastery Recovery (fires ONLY when all lesson variants are satisfied
  // and a strictly newer 0-hint attempt passes after cooldown or Gate pass).
  const hasColdZeroHintRecovery = (exId: string): boolean => {
    const taintMs = lastTaintMsByEx.get(exId);
    if (taintMs === undefined || !Number.isFinite(taintMs)) return false;
    return attemptsForLesson.some((a) => {
      if (a.exerciseId !== exId || !a.passed || a.usedSolutionReveal) return false;
      if ((a.maxHintLevelUsed ?? 0) !== 0) return false;
      const attMs = Date.parse(a.createdAt);
      if (!Number.isFinite(attMs) || attMs <= taintMs) return false;
      const waitedCooldown = attMs - taintMs >= recoveryCooldownMs;
      return waitedCooldown || passedGateAssessment;
    });
  };

  const allLessonVariantsSatisfiedForOverflow =
    allVariantIdsSet.size > 0 &&
    Array.from(allVariantIdsSet).every(
      (vid) => rawCleanNoL5Variant.has(vid) || (rawPassed.has(vid) && hasColdZeroHintRecovery(vid)),
    );

  if (allLessonVariantsSatisfiedForOverflow) {
    for (const vid of allVariantIdsSet) {
      if (!independentPassedIds.has(vid) && hasColdZeroHintRecovery(vid)) {
        independentPassedIds.add(vid);
      }
    }
    for (const coreId of candidateCoreIds) {
      if (allVariantIdsSet.has(coreId) || independentPassedIds.has(coreId)) continue;
      if (passedIds.has(coreId) && hasColdZeroHintRecovery(coreId)) {
        independentPassedIds.add(coreId);
      }
    }
  }

  return { passedIds, independentPassedIds };
}

/**
 * Single source of truth for independent exercise solve counts across `/learn`, `/practice`, `/career`, and SkillEvidence.
 */
export function computeIndependentSolvedExerciseIds(options: {
  lessonIds: readonly string[];
  codingAttempts: readonly CodingAttempt[];
  taintedExerciseIds: ReadonlySet<string>;
  exerciseStates?: readonly ExerciseStateMasteryInput[];
  getCoreIds: (lessonId: string) => string[];
  getVariantsMap: (lessonId: string) => Record<string, string[]>;
  isGatePassed?: (lessonId: string) => boolean;
}): Set<string> {
  const attemptsByLesson = new Map<string, CodingAttempt[]>();
  for (const a of options.codingAttempts) {
    const list = attemptsByLesson.get(a.lessonId) ?? [];
    list.push(a);
    attemptsByLesson.set(a.lessonId, list);
  }
  const statesByLesson = new Map<string, ExerciseStateMasteryInput[]>();
  for (const st of options.exerciseStates ?? []) {
    if (!st.lessonId) continue;
    const list = statesByLesson.get(st.lessonId) ?? [];
    list.push(st);
    statesByLesson.set(st.lessonId, list);
  }

  const independentAll = new Set<string>();
  for (const lessonId of options.lessonIds) {
    const lessonAttempts = attemptsByLesson.get(lessonId) ?? [];
    if (lessonAttempts.length === 0) continue;
    const { independentPassedIds } = computeEffectiveLessonExerciseSets({
      attemptsForLesson: lessonAttempts,
      taintedExerciseIds: options.taintedExerciseIds,
      variantsByOriginal: options.getVariantsMap(lessonId),
      requiredExerciseIds: options.getCoreIds(lessonId),
      exerciseStates: statesByLesson.get(lessonId) ?? options.exerciseStates,
      passedGateAssessment: options.isGatePassed ? options.isGatePassed(lessonId) : false,
    });
    for (const id of independentPassedIds) {
      independentAll.add(id);
    }
  }
  return independentAll;
}

export interface LessonExerciseCountSummary {
  coreTotal: number;
  corePassedCount: number;
  coreIndependentCount: number;
  variantTotal: number;
  variantPassedCount: number;
  variantIndependentCount: number;
}

export function summarizeLessonExerciseCounts(
  coreExerciseIds: readonly string[],
  variantExerciseIds: readonly string[],
  progress?: Pick<LessonProgress, 'passedExerciseIds' | 'independentSolveExerciseIds'> | null,
): LessonExerciseCountSummary {
  const passedSet = new Set(progress?.passedExerciseIds ?? []);
  const independentSet = new Set(progress?.independentSolveExerciseIds ?? []);

  return {
    coreTotal: coreExerciseIds.length,
    corePassedCount: coreExerciseIds.filter((id) => passedSet.has(id)).length,
    coreIndependentCount: coreExerciseIds.filter((id) => independentSet.has(id)).length,
    variantTotal: variantExerciseIds.length,
    variantPassedCount: variantExerciseIds.filter((id) => passedSet.has(id)).length,
    variantIndependentCount: variantExerciseIds.filter((id) => independentSet.has(id)).length,
  };
}

export interface MasteryProgressCountSummary {
  masteredCount: number;
  reviewNeededCount: number;
  totalAchievedMasteryCount: number;
  assessmentPassedCount: number;
  practicedCount: number;
  learningCount: number;
  notStartedCount: number;
}

export function summarizeMasteryProgressCounts(
  progressList: readonly Pick<LessonProgress, 'masteryState'>[],
): MasteryProgressCountSummary {
  let masteredCount = 0;
  let reviewNeededCount = 0;
  let assessmentPassedCount = 0;
  let practicedCount = 0;
  let learningCount = 0;
  let notStartedCount = 0;

  for (const p of progressList) {
    switch (p.masteryState) {
      case 'MASTERED':
        masteredCount += 1;
        break;
      case 'REVIEW_NEEDED':
        reviewNeededCount += 1;
        break;
      case 'ASSESSMENT_PASSED':
        assessmentPassedCount += 1;
        break;
      case 'PRACTICED':
        practicedCount += 1;
        break;
      case 'LEARNING':
        learningCount += 1;
        break;
      default:
        notStartedCount += 1;
        break;
    }
  }

  return {
    masteredCount,
    reviewNeededCount,
    totalAchievedMasteryCount: masteredCount + reviewNeededCount,
    assessmentPassedCount,
    practicedCount,
    learningCount,
    notStartedCount,
  };
}

export interface FailedAssessmentLessonRecommendation {
  id: string;
  titleVi: string;
  href: string;
  matchedQuestionIds: string[];
}

export function recommendLessonsForFailedAssessment(
  outcome: Pick<GradedAssessmentOutcome, 'details'>,
  phaseLessons: readonly {
    id: string;
    titleVi: string;
    titleEn?: string;
    skillIds?: readonly string[];
    summaryVi?: string;
  }[],
  questions?: readonly Pick<AssessmentQuestionSpec, 'id' | 'domain' | 'promptMarkdownVi'>[],
): FailedAssessmentLessonRecommendation[] {
  if (phaseLessons.length === 0) return [];
  const failedDetails = outcome.details.filter((d) => !d.correct);
  if (failedDetails.length === 0) {
    return phaseLessons.slice(0, 3).map((l) => ({
      id: l.id,
      titleVi: l.titleVi,
      href: `/learn/${l.id}`,
      matchedQuestionIds: [],
    }));
  }

  const questionMap = new Map((questions ?? []).map((q) => [q.id, q]));
  const scored = phaseLessons.map((lesson, orderIdx) => {
    const lessonText = [
      lesson.titleVi,
      lesson.titleEn ?? '',
      lesson.summaryVi ?? '',
      ...(lesson.skillIds ?? []).map((s) => s.replace(/^skill-/, '').replace(/-/g, ' ')),
    ].join(' ');
    const lessonTokens = new Set(
      extractTokens(lessonText).filter((t) => t.length >= 2 && !RUBRIC_STOPWORDS.has(t)),
    );

    const matchedQuestionIds: string[] = [];
    let score = 0;

    for (const d of failedDetails) {
      const qSpec = questionMap.get(d.questionId);
      const qText = [
        d.domain.replace(/_/g, ' '),
        d.explanationVi,
        qSpec?.promptMarkdownVi ?? '',
      ].join(' ');
      const qTokens = new Set(
        extractTokens(qText).filter((t) => t.length >= 3 && !RUBRIC_STOPWORDS.has(t)),
      );
      let hits = 0;
      for (const tok of qTokens) {
        if (lessonTokens.has(tok)) {
          hits += 1;
        }
      }
      if (hits > 0) {
        matchedQuestionIds.push(d.questionId);
        score += hits;
      }
    }

    return {
      lesson,
      orderIdx,
      score,
      matchedQuestionIds,
    };
  });

  const positiveMatches = scored
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score || a.orderIdx - b.orderIdx);

  if (positiveMatches.length > 0) {
    return positiveMatches.slice(0, 4).map((entry) => ({
      id: entry.lesson.id,
      titleVi: entry.lesson.titleVi,
      href: `/learn/${entry.lesson.id}`,
      matchedQuestionIds: entry.matchedQuestionIds,
    }));
  }

  return phaseLessons.slice(0, 4).map((lesson) => ({
    id: lesson.id,
    titleVi: lesson.titleVi,
    href: `/learn/${lesson.id}`,
    matchedQuestionIds: failedDetails.map((d) => d.questionId),
  }));
}

export function resolveSm2ReviewItemHref(
  item: Pick<ReviewSchedule, 'itemId' | 'itemType' | 'titleVi'>,
): string {
  const id = (item.itemId ?? '').trim();
  if (item.itemType === 'VOCABULARY' || id.startsWith('vocab-') || id.startsWith('term-')) {
    const headWord = (item.titleVi ?? '').split(' (')[0]?.trim() ?? '';
    const query = headWord || id.replace(/^vocab-/, '');
    return query ? `/english?q=${encodeURIComponent(query)}` : '/english';
  }
  if (id === 'assess-diag-00') {
    return '/onboarding';
  }
  if (id.startsWith('assess-')) {
    return `/assessments/${encodeURIComponent(id)}`;
  }
  if (item.itemType === 'EXERCISE' || id.startsWith('ex-') || id.startsWith('drill-')) {
    return `/practice/${encodeURIComponent(id)}`;
  }
  if (id.startsWith('lesson-')) {
    return `/learn/${encodeURIComponent(id)}`;
  }
  if (id.startsWith('proj-') || id.startsWith('mini-')) {
    return `/projects/${encodeURIComponent(id)}`;
  }
  return '/learn';
}

/**
 * 6-state Mastery State Machine:
 * NOT_STARTED -> LEARNING -> PRACTICED -> ASSESSMENT_PASSED -> MASTERED <-> REVIEW_NEEDED
 */
export function computeLessonMasteryState(options: {
  viewedAt: string | null;
  completedReading: boolean;
  attemptsForLesson: readonly CodingAttempt[];
  requiredExerciseIds?: readonly string[];
  passedGateAssessment: boolean;
  hasOverdueReview?: boolean;
  taintedExerciseIds?: ReadonlySet<string>;
  variantsByOriginal?: Record<string, string[]>;
  exerciseStates?: readonly ExerciseStateMasteryInput[];
  recoveryCooldownMs?: number;
}): MasteryState {
  const {
    viewedAt,
    completedReading,
    attemptsForLesson,
    requiredExerciseIds = [],
    passedGateAssessment,
    hasOverdueReview = false,
    taintedExerciseIds,
    variantsByOriginal,
    exerciseStates,
    recoveryCooldownMs,
  } = options;

  const { passedIds, independentPassedIds } = computeEffectiveLessonExerciseSets({
    attemptsForLesson,
    taintedExerciseIds,
    variantsByOriginal,
    requiredExerciseIds,
    exerciseStates,
    passedGateAssessment,
    recoveryCooldownMs,
  });

  const hasAllRequiredPassed =
    requiredExerciseIds.length > 0
      ? requiredExerciseIds.every((id) => passedIds.has(id))
      : passedIds.size > 0;

  const hasRequiredIndependent =
    requiredExerciseIds.length > 0
      ? requiredExerciseIds.every((id) => independentPassedIds.has(id))
      : independentPassedIds.size > 0;

  if (hasOverdueReview && passedGateAssessment && hasRequiredIndependent) {
    return 'REVIEW_NEEDED';
  }

  if (passedGateAssessment && hasRequiredIndependent) {
    return 'MASTERED';
  }

  if (passedGateAssessment) {
    return 'ASSESSMENT_PASSED';
  }

  if (hasAllRequiredPassed) {
    return 'PRACTICED';
  }

  if (viewedAt || completedReading || attemptsForLesson.length > 0) {
    return 'LEARNING';
  }

  return 'NOT_STARTED';
}

export function applyReadingProgress(
  existing: LessonProgress | undefined,
  lessonId: string,
  completedReading: boolean,
): LessonProgress {
  const now = new Date().toISOString();
  const baseState = existing?.masteryState ?? 'NOT_STARTED';
  const nextState: MasteryState = baseState === 'NOT_STARTED' ? 'LEARNING' : baseState;

  return {
    lessonId,
    masteryState: nextState,
    viewedAt: existing?.viewedAt ?? now,
    completedReading: existing?.completedReading || completedReading,
    bookmarked: existing?.bookmarked ?? false,
    noteMarkdown: existing?.noteMarkdown ?? '',
    passedExerciseIds: existing?.passedExerciseIds ?? [],
    independentSolveExerciseIds: existing?.independentSolveExerciseIds ?? [],
    lastScore: existing?.lastScore ?? null,
    updatedAt: now,
  };
}

export function applyCodingAttemptToProgress(options: {
  existing: LessonProgress | undefined;
  attempt: CodingAttempt;
  requiredExerciseIds: string[];
  passedGateAssessment: boolean;
  allAttemptsForLesson: CodingAttempt[];
  taintedExerciseIds?: ReadonlySet<string>;
  variantsByOriginal?: Record<string, string[]>;
  hasOverdueReview?: boolean;
  exerciseStates?: readonly ExerciseStateMasteryInput[];
  recoveryCooldownMs?: number;
}): LessonProgress {
  const {
    existing,
    attempt,
    requiredExerciseIds,
    passedGateAssessment,
    allAttemptsForLesson,
    taintedExerciseIds,
    variantsByOriginal,
    hasOverdueReview,
    exerciseStates,
    recoveryCooldownMs,
  } = options;
  const now = new Date().toISOString();
  const combined = [...allAttemptsForLesson, attempt];

  const { passedIds, independentPassedIds } = computeEffectiveLessonExerciseSets({
    attemptsForLesson: combined,
    taintedExerciseIds,
    variantsByOriginal,
    requiredExerciseIds,
    exerciseStates,
    passedGateAssessment,
    recoveryCooldownMs,
  });

  const masteryState = computeLessonMasteryState({
    viewedAt: existing?.viewedAt ?? now,
    completedReading: existing?.completedReading ?? false,
    attemptsForLesson: combined,
    requiredExerciseIds,
    passedGateAssessment,
    hasOverdueReview: hasOverdueReview ?? existing?.masteryState === 'REVIEW_NEEDED',
    taintedExerciseIds,
    variantsByOriginal,
    exerciseStates,
    recoveryCooldownMs,
  });

  return {
    lessonId: attempt.lessonId,
    masteryState,
    viewedAt: existing?.viewedAt ?? now,
    completedReading: existing?.completedReading ?? false,
    bookmarked: existing?.bookmarked ?? false,
    noteMarkdown: existing?.noteMarkdown ?? '',
    passedExerciseIds: Array.from(passedIds),
    independentSolveExerciseIds: Array.from(independentPassedIds),
    lastScore:
      attempt.totalTests > 0 ? attempt.passedTests / attempt.totalTests : attempt.passed ? 1 : 0,
    updatedAt: now,
  };
}

export function aggregateSkillEvidence(options: {
  skillId: string;
  attempts: CodingAttempt[];
  assessmentResults: AssessmentResult[];
  completedProjectIds: string[];
  linkedExerciseIds: string[];
  linkedAssessmentIds: string[];
  linkedProjectIds: string[];
  taintedExerciseIds?: ReadonlySet<string>;
  redeemedExerciseIds?: ReadonlySet<string>;
  referenceRevealedProjectIds?: ReadonlySet<string>;
}): SkillEvidence {
  const {
    skillId,
    attempts,
    assessmentResults,
    completedProjectIds,
    linkedExerciseIds,
    linkedAssessmentIds,
    linkedProjectIds,
    taintedExerciseIds,
    redeemedExerciseIds,
  } = options;

  const everTainted = new Set<string>(taintedExerciseIds ?? []);
  for (const a of attempts) {
    if (a.usedSolutionReveal) {
      everTainted.add(a.exerciseId);
    }
  }

  const passedAssessmentIds = assessmentResults
    .filter((r) => r.passed && linkedAssessmentIds.includes(r.assessmentId))
    .map((r) => r.assessmentId);

  const independentSet = new Set<string>();
  for (const a of attempts) {
    if (
      a.passed &&
      !a.usedSolutionReveal &&
      !everTainted.has(a.exerciseId) &&
      linkedExerciseIds.length > 0 &&
      linkedExerciseIds.includes(a.exerciseId)
    ) {
      independentSet.add(a.exerciseId);
    }
  }
  if (redeemedExerciseIds) {
    for (const exId of redeemedExerciseIds) {
      if (linkedExerciseIds.includes(exId)) {
        independentSet.add(exId);
      }
    }
  }
  const independentExerciseIds = Array.from(independentSet);

  const matchedProjects = completedProjectIds.filter((p) => linkedProjectIds.includes(p));
  const evidenceCount =
    passedAssessmentIds.length + independentExerciseIds.length + matchedProjects.length;

  let masteryState: MasteryState = 'NOT_STARTED';
  if (passedAssessmentIds.length > 0 && independentExerciseIds.length > 0) {
    masteryState = 'MASTERED';
  } else if (passedAssessmentIds.length > 0) {
    masteryState = 'ASSESSMENT_PASSED';
  } else if (
    independentExerciseIds.length > 0 ||
    (linkedExerciseIds.length > 0 &&
      attempts.some((a) => a.passed && linkedExerciseIds.includes(a.exerciseId)))
  ) {
    masteryState = 'PRACTICED';
  }

  return {
    skillId,
    masteryState,
    evidenceCount,
    passedAssessmentIds: Array.from(new Set(passedAssessmentIds)),
    independentExerciseIds,
    completedProjectIds: matchedProjects,
    updatedAt: new Date().toISOString(),
  };
}

/**
 * Computes the calendar day key (`YYYY-MM-DD`) in Vietnam local time (`UTC+07:00`).
 */
export function getVietnamStudyDayKey(dateInput: Date | string | number): string {
  const ms =
    typeof dateInput === 'number'
      ? dateInput
      : typeof dateInput === 'string'
        ? Date.parse(dateInput)
        : dateInput.getTime();
  if (!Number.isFinite(ms)) return '1970-01-01';
  const vnDate = new Date(ms + VIETNAM_UTC_OFFSET_MS);
  return vnDate.toISOString().slice(0, 10);
}

/**
 * SM-2 Spaced Repetition Scheduler (0-5 recall quality) with:
 * - Vietnam local study day (`UTC+07:00`) midnight alignment so late-night reviews are ready next morning
 * - Duplicate same-day positive-tap idempotency before `dueAt` (immune to minor NTP skew)
 * - Rapid double-tap guard (`SM2_LAPSE_DOUBLE_TAP_GUARD_MS`) on `quality < 3` ("Quên")
 * - `MAX_SM2_INTERVAL_DAYS` (180 days) ceiling and `NaN`/`Infinity` input clamping
 */
export function updateSm2ReviewSchedule(
  current: ReviewSchedule,
  quality: 0 | 1 | 2 | 3 | 4 | 5 | number,
  nowDate: Date = new Date(),
): ReviewSchedule {
  const rawNowMs = nowDate instanceof Date ? nowDate.getTime() : Date.parse(String(nowDate));
  const nowMs = Number.isFinite(rawNowMs) ? rawNowMs : Date.now();
  const safeNowDate = new Date(nowMs);
  const dueMs = Date.parse(current.dueAt);
  const lastMs = current.lastReviewedAt ? Date.parse(current.lastReviewedAt) : Number.NaN;

  const qNum = Number.isFinite(quality) ? Math.min(5, Math.max(0, Math.round(quality))) : 0;
  let repetitions =
    Number.isFinite(current.repetitions) && current.repetitions >= 0
      ? Math.floor(current.repetitions)
      : 0;
  let intervalDays =
    Number.isFinite(current.intervalDays) && current.intervalDays >= 1
      ? Math.min(MAX_SM2_INTERVAL_DAYS, Math.round(current.intervalDays))
      : 1;
  let easeFactor =
    Number.isFinite(current.easeFactor)
      ? Math.min(3.0, Math.max(1.3, current.easeFactor))
      : 2.5;
  let lapses =
    Number.isFinite(current.lapses) && current.lapses >= 0
      ? Math.floor(current.lapses)
      : 0;

  // 1. Same-Vietnam-day duplicate positive-tap idempotency before `dueAt`
  if (
    qNum >= 3 &&
    repetitions >= 1 &&
    Number.isFinite(lastMs) &&
    Number.isFinite(dueMs) &&
    nowMs < dueMs &&
    getVietnamStudyDayKey(safeNowDate) === getVietnamStudyDayKey(new Date(lastMs))
  ) {
    return {
      ...current,
      intervalDays,
      easeFactor: Number(easeFactor.toFixed(2)),
      repetitions,
      lapses,
      lastReviewedAt: safeNowDate.toISOString(),
    };
  }

  // 2. Rapid accidental double-tap guard on quality < 3 ("Quên") within 10s
  if (
    qNum < 3 &&
    repetitions === 0 &&
    intervalDays === 1 &&
    Number.isFinite(lastMs) &&
    Number.isFinite(dueMs) &&
    nowMs < dueMs &&
    Math.abs(nowMs - lastMs) < SM2_LAPSE_DOUBLE_TAP_GUARD_MS
  ) {
    return {
      ...current,
      intervalDays: 1,
      easeFactor: Number(easeFactor.toFixed(2)),
      repetitions: 0,
      lapses,
      lastReviewedAt: safeNowDate.toISOString(),
    };
  }

  if (qNum < 3) {
    repetitions = 0;
    intervalDays = 1;
    lapses += 1;
  } else {
    if (repetitions === 0) {
      intervalDays = 1;
    } else if (repetitions === 1) {
      intervalDays = 6;
    } else {
      intervalDays = Math.min(MAX_SM2_INTERVAL_DAYS, Math.round(intervalDays * easeFactor));
    }
    repetitions += 1;
  }

  const nextEase = easeFactor + (0.1 - (5 - qNum) * (0.08 + (5 - qNum) * 0.02));
  easeFactor = Number(Math.min(3.0, Math.max(1.3, nextEase)).toFixed(2));

  const boundedInterval = Math.min(MAX_SM2_INTERVAL_DAYS, Math.max(1, intervalDays));
  const todayVnDayIdx = getVietnamStudyDayIndex(nowMs);
  const nextDueMs = getVietnamStudyDayStartUtcMs(todayVnDayIdx + boundedInterval);

  return {
    ...current,
    intervalDays: boundedInterval,
    easeFactor,
    repetitions,
    lapses,
    dueAt: new Date(nextDueMs).toISOString(),
    lastReviewedAt: safeNowDate.toISOString(),
  };
}

export interface PrioritizedSm2Backlog {
  dueTodayBatch: ReviewSchedule[];
  deferredBacklog: ReviewSchedule[];
  totalOverdueCount: number;
}

/**
 * Caps daily overdue SM-2 review load after multi-week study breaks so a large backlog
 * never deadlocks the learner's weekly budget. Orders overdue items by highest lapse risk
 * and oldest epoch `dueAt` first.
 */
export function prioritizeSm2Backlog(
  schedules: readonly ReviewSchedule[],
  nowDate: Date = new Date(),
  maxDailyItems = 15,
): PrioritizedSm2Backlog {
  const rawNowMs = nowDate instanceof Date ? nowDate.getTime() : Date.parse(String(nowDate));
  const nowMs = Number.isFinite(rawNowMs) ? rawNowMs : Date.now();
  const safeCap =
    typeof maxDailyItems === 'number' && Number.isFinite(maxDailyItems)
      ? Math.max(1, Math.floor(maxDailyItems))
      : 15;
  const overdue = schedules
    .filter((item) => parseSm2DueMs(item.dueAt) <= nowMs)
    .sort((a, b) => {
      if (b.lapses !== a.lapses) return b.lapses - a.lapses;
      const dueDiff = parseSm2DueMs(a.dueAt) - parseSm2DueMs(b.dueAt);
      if (dueDiff !== 0) return dueDiff;
      return a.id.localeCompare(b.id);
    });

  return {
    dueTodayBatch: overdue.slice(0, safeCap),
    deferredBacklog: overdue.slice(safeCap),
    totalOverdueCount: overdue.length,
  };
}
