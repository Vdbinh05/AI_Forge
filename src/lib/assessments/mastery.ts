import type {
  AssessmentResult,
  CodingAttempt,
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
  'capped', 'capping', 'lowered', 'lowering', 'cut',
];

const ENGLISH_CONSTRAINT_TOKENS = new Set([
  'vram', 'gb', 'mb', 'ram', 'oom', 'leakage', 'latency', 'p95', 'imbalance',
  'imbalanced', 'overfitting', 'overfit', 'underfitting', 'memory', 'batch',
  'constraint', 'bottleneck', 'gpu', 'cpu', 'precision', 'recall', 'fp16', 'amp',
  'int8', 'drift', 'noise', 'skew', 'hallucination', 'context', 'throughput',
]);

const NEGATED_MISCONCEPTION_PATTERNS: RegExp[] = [
  /(?:nên|phải|cần)\s+(?:bật|dùng|áp\s+dụng|chạy)\s+(?:random\s+)?augmentation\s+(?:trên|cho)\s+(?:tập\s+)?(?:val|validation|test)/i,
  /\b(?:should|must)\s+(?:enable|use|apply|run)\s+(?:random\s+)?augmentation\s+(?:on|to|for)\s+(?:the\s+)?(?:val|validation|test)\b/i,
  /(?:nên|phải|cần)\s+gọi\s+`?model\.train\(\)`?\s+khi\s+(?:đánh\s+giá|suy\s+luận|kiểm\s+thử|test|eval)/i,
  /\b(?:should|must|always)\s+call\s+`?model\.train\(\)`?\s+during\s+(?:eval|evaluation|inference|testing|test)\b/i,
  /(?:nên|phải|cần)\s+fit\s+(?:scaler|standardscaler|minmaxscaler|imputer)[^.!?\n]{0,40}trước\s+khi\s+(?:split|chia)/i,
  /(?:nên|phải|cần)\s+tính\s+`?(?:mean|std)`?\s+trên\s+(?:toàn\s+bộ|cả\s+tập)[^.!?\n]{0,40}trước\s+khi\s+(?:split|chia)/i,
  /\b(?:should|must)\s+fit\s+(?:the\s+)?(?:scaler|standardscaler|imputer)\s+(?:on\s+all|before\s+split)/i,
  /`?if\s+not\s+lr`?\s+(?:an\s+toàn\s+hơn|tốt\s+hơn)\s+`?(?:if\s+lr\s+)?is\s+none`?/i,
];

function extractTokens(text: string): string[] {
  return (
    text
      .toLowerCase()
      .normalize('NFC')
      .match(/[\p{L}\p{N}_.-]+/gu) ?? []
  );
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

  // Prefer non-prompt diagnostic concepts so echoing terms already in the prompt cannot satisfy a cluster
  const useNonPromptOnly = nonPromptTokens.length > 0 || nonPromptSymbols.length > 0;
  return {
    tokens: new Set(useNonPromptOnly ? nonPromptTokens : allTokens),
    symbols: useNonPromptOnly ? nonPromptSymbols : allSymbols,
  };
}

/**
 * Validates open-ended self-review explanations against length, lexical diversity,
 * anti-prompt-echo novelty, non-prompt concept-cluster coverage, reasoning markers,
 * language requirement (English for Track B eng-q5), and misconception guards.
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
  for (const antiPattern of NEGATED_MISCONCEPTION_PATTERNS) {
    if (antiPattern.test(normalizedAnswer)) {
      return false;
    }
  }

  // Anti-prompt-echo guard: copying/paraphrasing only words already in promptMarkdownVi never grants credit
  const rawPrompt = (question.promptMarkdownVi ?? '').trim();
  const normalizedPrompt = rawPrompt.toLowerCase().normalize('NFC');
  const promptTokens = new Set(extractTokens(rawPrompt));
  const promptSymbols = new Set(extractInlineSymbols(rawPrompt));

  if (normalizedPrompt.length > 0) {
    const compactAns = normalizedAnswer.replace(/[`*_#>\s.,;:!?()[\]'"-]/g, '');
    const compactPrompt = normalizedPrompt.replace(/[`*_#>\s.,;:!?()[\]'"-]/g, '');
    if (compactAns === compactPrompt || compactPrompt.includes(compactAns)) {
      return false;
    }
    const contentWords = words.filter((w) => w.length >= 2 && !RUBRIC_STOPWORDS.has(w));
    const novelContentWords = Array.from(
      new Set(contentWords.filter((w) => !promptTokens.has(w))),
    );
    if (novelContentWords.length < 3) {
      return false;
    }
  }

  const answerSet = new Set(words);

  // Special handling when prompt explicitly requires an English technical writeup (e.g., Track B eng-q5)
  const expectsEnglishWriteup = /viết\s+bằng\s+tiếng\s+anh/i.test(rawPrompt);
  if (expectsEnglishWriteup) {
    const asciiEnglishWords = new Set(
      words.filter(
        (w) =>
          /^[a-z]{4,}$/.test(w) &&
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
    const hasQuantifiedResult =
      /\b\d+(?:\.\d+)?\s*(?:%|x|gb|mb|ms|s|fps|qps|f1|iou|map|acc|accuracy|recall|precision|epochs?|batches?|samples?)\b/i.test(
        trimmed,
      ) ||
      /\b(?:f1|iou|acc|accuracy|latency|vram|memory|loss|recall|precision)\s*(?:of|=|to|by|at|under|below)?\s*\d+(?:\.\d+)?/i.test(
        trimmed,
      );
    return hasEnglishReasoningOrAction && hasConstraint && hasQuantifiedResult;
  }

  const matchedReasoning =
    VI_REASONING_MARKERS.some((marker) => answerSet.has(marker)) ||
    EN_REASONING_AND_ACTION_MARKERS.some((marker) => answerSet.has(marker));
  if (!matchedReasoning) return false;

  const checklistItems = (question.rubricChecklistVi ?? []).filter((item) => item.trim().length > 0);
  if (checklistItems.length > 0) {
    const clusters = checklistItems.map((item) =>
      extractConceptCluster(item, promptTokens, promptSymbols),
    );
    let coveredClusters = 0;
    for (const cluster of clusters) {
      let clusterHit = false;
      for (const sym of cluster.symbols) {
        if (normalizedAnswer.includes(sym)) {
          clusterHit = true;
          break;
        }
      }
      if (!clusterHit) {
        for (const tok of cluster.tokens) {
          if (answerSet.has(tok)) {
            clusterHit = true;
            break;
          }
        }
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
      const parsed = typeof ans === 'number' ? ans : Number(ans);
      const tol = q.numericTolerance ?? 0;
      correct =
        !Number.isNaN(parsed) &&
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
  attemptsForLesson: CodingAttempt[];
  taintedExerciseIds?: ReadonlySet<string>;
  variantsByOriginal?: Record<string, string[]>;
  requiredExerciseIds?: string[];
}): {
  passedIds: Set<string>;
  independentPassedIds: Set<string>;
} {
  const {
    attemptsForLesson,
    taintedExerciseIds,
    variantsByOriginal = {},
    requiredExerciseIds = [],
  } = options;

  const everTainted = new Set<string>(taintedExerciseIds ?? []);
  for (const a of attemptsForLesson) {
    if (a.usedSolutionReveal) {
      everTainted.add(a.exerciseId);
    }
  }

  const rawPassed = new Set<string>();
  const rawCleanIndependent = new Set<string>();
  const rawCleanNoL5Variant = new Set<string>();

  for (const a of attemptsForLesson) {
    if (!a.passed) continue;
    rawPassed.add(a.exerciseId);
    if (!a.usedSolutionReveal && !everTainted.has(a.exerciseId)) {
      rawCleanIndependent.add(a.exerciseId);
      if ((a.maxHintLevelUsed ?? 0) <= 4) {
        rawCleanNoL5Variant.add(a.exerciseId);
      }
    }
  }

  const passedIds = new Set<string>(rawPassed);
  const independentPassedIds = new Set<string>(rawCleanIndependent);
  const usedCleanVariantIds = new Set<string>();
  const allVariantIdsSet = new Set<string>();

  // Pass 1: Direct 1-to-1 variant redemption (variantOfExerciseId -> origId)
  for (const [origId, variantIds] of Object.entries(variantsByOriginal)) {
    for (const vid of variantIds) allVariantIdsSet.add(vid);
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
  // belonging to this lesson can redeem 1 tainted core exercise in the same lesson that lacked a direct variant.
  const spareCleanVariants = Array.from(allVariantIdsSet).filter(
    (vid) => rawCleanNoL5Variant.has(vid) && !usedCleanVariantIds.has(vid),
  );
  if (spareCleanVariants.length > 0) {
    const candidateCoreIds =
      requiredExerciseIds.length > 0
        ? requiredExerciseIds
        : Array.from(
            new Set([
              ...Object.keys(variantsByOriginal),
              ...Array.from(passedIds).filter((id) => !allVariantIdsSet.has(id)),
              ...Array.from(everTainted).filter((id) => !allVariantIdsSet.has(id)),
            ]),
          );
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

  return { passedIds, independentPassedIds };
}

/**
 * 6-state Mastery State Machine:
 * NOT_STARTED -> LEARNING -> PRACTICED -> ASSESSMENT_PASSED -> MASTERED <-> REVIEW_NEEDED
 * Anti-gaming invariants (V3):
 * - Reading alone or solving only 1/3 exercises keeps state at LEARNING (never PRACTICED).
 * - Passing ALL core required exercises elevates to PRACTICED.
 * - Revealing L6 (or brute-forcing MCQ wrong choices) permanently taints that exerciseId across F5 reloads;
 *   independent mastery on a tainted exercise can only be redeemed by solving a linked variant exercise cleanly (<= L4).
 * - Passed Mastery Gate + all required exercises independently solved reaches MASTERED.
 */
export function computeLessonMasteryState(options: {
  viewedAt: string | null;
  completedReading: boolean;
  attemptsForLesson: CodingAttempt[];
  requiredExerciseIds?: string[];
  passedGateAssessment: boolean;
  hasOverdueReview?: boolean;
  taintedExerciseIds?: ReadonlySet<string>;
  variantsByOriginal?: Record<string, string[]>;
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
  } = options;

  const { passedIds, independentPassedIds } = computeEffectiveLessonExerciseSets({
    attemptsForLesson,
    taintedExerciseIds,
    variantsByOriginal,
    requiredExerciseIds,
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
  // Reading NEVER elevates past LEARNING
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
}): LessonProgress {
  const {
    existing,
    attempt,
    requiredExerciseIds,
    passedGateAssessment,
    allAttemptsForLesson,
    taintedExerciseIds,
    variantsByOriginal,
  } = options;
  const now = new Date().toISOString();
  const combined = [...allAttemptsForLesson, attempt];

  const { passedIds, independentPassedIds } = computeEffectiveLessonExerciseSets({
    attemptsForLesson: combined,
    taintedExerciseIds,
    variantsByOriginal,
    requiredExerciseIds,
  });

  const masteryState = computeLessonMasteryState({
    viewedAt: existing?.viewedAt ?? now,
    completedReading: existing?.completedReading ?? false,
    attemptsForLesson: combined,
    requiredExerciseIds,
    passedGateAssessment,
    taintedExerciseIds,
    variantsByOriginal,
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
 * SM-2 Spaced Repetition Scheduler (0-5 recall quality).
 */
export function updateSm2ReviewSchedule(
  current: ReviewSchedule,
  quality: 0 | 1 | 2 | 3 | 4 | 5,
  nowDate: Date = new Date(),
): ReviewSchedule {
  let repetitions = current.repetitions;
  let intervalDays = current.intervalDays;
  let easeFactor = current.easeFactor;
  let lapses = current.lapses;

  if (quality < 3) {
    repetitions = 0;
    intervalDays = 1;
    lapses += 1;
  } else {
    if (repetitions === 0) {
      intervalDays = 1;
    } else if (repetitions === 1) {
      intervalDays = 6;
    } else {
      intervalDays = Math.round(intervalDays * easeFactor);
    }
    repetitions += 1;
  }

  const nextEase = easeFactor + (0.1 - (5 - quality) * (0.08 + (5 - quality) * (0.02)));
  easeFactor = Number(Math.min(3.0, Math.max(1.3, nextEase)).toFixed(2));

  const nextDue = new Date(nowDate.getTime() + intervalDays * 24 * 60 * 60 * 1000);

  return {
    ...current,
    intervalDays: Math.max(1, intervalDays),
    easeFactor,
    repetitions,
    lapses,
    dueAt: nextDue.toISOString(),
    lastReviewedAt: nowDate.toISOString(),
  };
}
