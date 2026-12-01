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
  'nêu', 'rõ', 'giải', 'thích', 'của', 'với', 'cho', 'tại', 'khi', 'nên', 'để',
  'vào', 'như', 'cần', 'các', 'một', 'là', 'và', 'hay', 'hoặc', 'bị', 'trên',
  'dưới', 'làm', 'giúp', 'trong', 'không', 'khiến', 'chỉ', 'được', 'theo', 'bằng',
  'giữa', 'còn', 'nếu', 'thì', 'mà', 'qua', 'về', 'sau', 'trước', 'những', 'đây',
  'mỗi', 'câu', 'bài', 'viết', 'chúng', 'tôi', 'bạn', 'hay', 'đều', 'hãy',
]);

const REASONING_MARKERS = [
  'vì', 'nên', 'do', 'bởi', 'dẫn', 'làm', 'tránh', 'giúp', 'khác', 'ngăn', 'chỉ',
  'thay', 'nếu', 'cần', 'gây', 'giảm', 'tăng', 'mất', 'rò', 'sai', 'đúng',
];

function extractTokens(text: string): string[] {
  return text
    .toLowerCase()
    .normalize('NFC')
    .match(/[\p{L}\p{N}_.-]+/gu) ?? [];
}

/**
 * Validates open-ended self-review explanations against length, lexical diversity,
 * and technical/checklist concept coverage so trivial/spam answers do not score.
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

  const referenceTexts = [
    ...(question.rubricChecklistVi ?? []),
    question.promptMarkdownVi,
    question.explanationVi,
  ].join(' ');

  const domainTokens = new Set(
    extractTokens(referenceTexts).filter((tok) => tok.length >= 2 && !RUBRIC_STOPWORDS.has(tok)),
  );
  const backtickSymbols = Array.from(referenceTexts.matchAll(/`([^`]+)`/g)).map((m) =>
    (m[1] ?? '').toLowerCase().trim(),
  );

  const normalizedAnswer = trimmed.toLowerCase().normalize('NFC');
  const answerSet = new Set(words);
  let matchedDomain = 0;
  for (const tok of domainTokens) {
    if (answerSet.has(tok)) matchedDomain += 1;
  }

  let matchedSymbol = 0;
  for (const sym of backtickSymbols) {
    if (sym.length >= 2 && normalizedAnswer.includes(sym)) matchedSymbol += 1;
  }

  const matchedReasoning = REASONING_MARKERS.some((marker) => answerSet.has(marker));
  return matchedDomain >= 2 || (matchedSymbol >= 1 && matchedReasoning);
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

/**
 * 6-state Mastery State Machine:
 * NOT_STARTED -> LEARNING -> PRACTICED -> ASSESSMENT_PASSED -> MASTERED <-> REVIEW_NEEDED
 * Anti-gaming invariant:
 * - Reading alone can ONLY elevate NOT_STARTED -> LEARNING.
 * - Independent coding (passed === true && !usedSolutionReveal) elevates to PRACTICED.
 * - Passed Mastery Gate elevates to ASSESSMENT_PASSED, and together with independent coding reaches MASTERED.
 * - Due spaced review item downgrades MASTERED -> REVIEW_NEEDED until refreshed.
 */
export function computeLessonMasteryState(options: {
  viewedAt: string | null;
  completedReading: boolean;
  attemptsForLesson: CodingAttempt[];
  requiredExerciseIds?: string[];
  passedGateAssessment: boolean;
  hasOverdueReview?: boolean;
}): MasteryState {
  const {
    viewedAt,
    completedReading,
    attemptsForLesson,
    requiredExerciseIds = [],
    passedGateAssessment,
    hasOverdueReview = false,
  } = options;

  const anyPassed = attemptsForLesson.some((a) => a.passed);
  const independentPassedIds = new Set(
    attemptsForLesson
      .filter((a) => a.passed && !a.usedSolutionReveal)
      .map((a) => a.exerciseId),
  );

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

  if (independentPassedIds.size > 0 || anyPassed) {
    return 'PRACTICED';
  }

  if (viewedAt || completedReading) {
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
}): LessonProgress {
  const { existing, attempt, requiredExerciseIds, passedGateAssessment, allAttemptsForLesson } =
    options;
  const now = new Date().toISOString();
  const combined = [...allAttemptsForLesson, attempt];

  const passedIds = Array.from(
    new Set(combined.filter((a) => a.passed).map((a) => a.exerciseId)),
  );
  const independentIds = Array.from(
    new Set(
      combined
        .filter((a) => a.passed && !a.usedSolutionReveal)
        .map((a) => a.exerciseId),
    ),
  );

  const masteryState = computeLessonMasteryState({
    viewedAt: existing?.viewedAt ?? now,
    completedReading: existing?.completedReading ?? false,
    attemptsForLesson: combined,
    requiredExerciseIds,
    passedGateAssessment,
  });

  return {
    lessonId: attempt.lessonId,
    masteryState,
    viewedAt: existing?.viewedAt ?? now,
    completedReading: existing?.completedReading ?? false,
    bookmarked: existing?.bookmarked ?? false,
    noteMarkdown: existing?.noteMarkdown ?? '',
    passedExerciseIds: passedIds,
    independentSolveExerciseIds: independentIds,
    lastScore: attempt.totalTests > 0 ? attempt.passedTests / attempt.totalTests : attempt.passed ? 1 : 0,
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
}): SkillEvidence {
  const {
    skillId,
    attempts,
    assessmentResults,
    completedProjectIds,
    linkedExerciseIds,
    linkedAssessmentIds,
    linkedProjectIds,
  } = options;

  const passedAssessmentIds = assessmentResults
    .filter((r) => r.passed && linkedAssessmentIds.includes(r.assessmentId))
    .map((r) => r.assessmentId);

  const independentExerciseIds = Array.from(
    new Set(
      attempts
        .filter(
          (a) =>
            a.passed &&
            !a.usedSolutionReveal &&
            linkedExerciseIds.length > 0 &&
            linkedExerciseIds.includes(a.exerciseId),
        )
        .map((a) => a.exerciseId),
    ),
  );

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

  const nextEase = easeFactor + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02));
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
