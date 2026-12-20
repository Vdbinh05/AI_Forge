import type {
  AiDependencyRisk,
  DiagnosticResult,
  PlacementDecision,
} from '@/types/domain';
import type { AssessmentQuestionSpec } from '@/lib/content/curriculum';
import { validateRubricSelfReview } from '@/lib/assessments/mastery';

export type DiagnosticDomain =
  | 'D1_CPP_LOGIC'
  | 'D2_PY_SYNTAX'
  | 'D3_CODE_REPAIR'
  | 'D4_GIT_CLI'
  | 'D5_MATH_AI'
  | 'D6_ML_HYGIENE'
  | 'D7_TECH_ENGLISH';

export const DIAGNOSTIC_DOMAIN_LABELS_VI: Record<DiagnosticDomain, string> = {
  D1_CPP_LOGIC: 'Tư duy Logic & Giải thuật (nền C++)',
  D2_PY_SYNTAX: 'Cú pháp Python & Tham chiếu đối tượng',
  D3_CODE_REPAIR: 'Tự đọc Traceback & Sửa lỗi không cần AI',
  D4_GIT_CLI: 'Git/GitHub, Terminal PowerShell & .venv',
  D5_MATH_AI: 'Toán AI (Vector, Ma trận, Đạo hàm)',
  D6_ML_HYGIENE: 'Vệ sinh dữ liệu ML & Thước đo đánh giá',
  D7_TECH_ENGLISH: 'Tiếng Anh kỹ thuật & Thông báo lỗi',
};

export interface DiagnosticSubmissionInput {
  questions: AssessmentQuestionSpec[];
  answers: Record<string, unknown>;
  aiHabitSelfReport: DiagnosticResult['aiHabitSelfReport'];
  durationMinutes: number;
  passedCodeQuestionIds?: string[];
}

export interface DomainScoreGranularity {
  domain: DiagnosticDomain;
  questionCount: number;
  totalPoints: number;
  achievableScores: number[];
  canHitExactHalf: boolean;
  minScoreForQuickReview: number | null;
}

export interface DiagnosticRecommendedLessonResolution {
  immediateLessonId: string;
  phase1EntryLessonId: string;
  requiresOrientationFirst: boolean;
}

/**
 * Resolves the immediate next lesson after Diagnostic submission so learners who have not yet
 * completed `lesson-p00-01` start with Orientation (matching `planner.nextRecommendedRefId`),
 * while preserving `DiagnosticResult.recommendedStartingLessonId` as the Phase 1 placement entry.
 */
export function resolveDiagnosticRecommendedLesson(
  diagnosticResult: Pick<DiagnosticResult, 'recommendedStartingLessonId'> | null | undefined,
  completedRefIds?: ReadonlySet<string>,
): DiagnosticRecommendedLessonResolution {
  const phase1EntryLessonId =
    diagnosticResult?.recommendedStartingLessonId ?? 'lesson-p01-01';
  const hasCompletedOrientation = completedRefIds?.has('lesson-p00-01') ?? false;
  return {
    immediateLessonId: hasCompletedOrientation ? phase1EntryLessonId : 'lesson-p00-01',
    phase1EntryLessonId,
    requiresOrientationFirst: !hasCompletedOrientation,
  };
}

/**
 * Computes the exact discrete set of achievable rounded scores (0..1) per diagnostic domain
 * from the active question bank and point weights so placement threshold behavior is transparent.
 */
export function getAchievableDomainScores(
  questionsOrSpec:
    | readonly Pick<AssessmentQuestionSpec, 'domain' | 'points'>[]
    | { questions: readonly Pick<AssessmentQuestionSpec, 'domain' | 'points'>[] },
): Record<DiagnosticDomain, DomainScoreGranularity> {
  const questions = Array.isArray(questionsOrSpec)
    ? questionsOrSpec
    : (questionsOrSpec as { questions: readonly Pick<AssessmentQuestionSpec, 'domain' | 'points'>[] }).questions;
  const byDomain = new Map<DiagnosticDomain, number[]>();
  for (const domain of Object.keys(DIAGNOSTIC_DOMAIN_LABELS_VI) as DiagnosticDomain[]) {
    byDomain.set(domain, []);
  }
  for (const q of questions) {
    const dom = q.domain as DiagnosticDomain;
    if (byDomain.has(dom)) {
      const pts = Number.isFinite(q.points) && q.points > 0 ? q.points : 1;
      byDomain.get(dom)!.push(pts);
    }
  }

  const out = {} as Record<DiagnosticDomain, DomainScoreGranularity>;
  for (const domain of Object.keys(DIAGNOSTIC_DOMAIN_LABELS_VI) as DiagnosticDomain[]) {
    const weights = byDomain.get(domain) ?? [];
    const totalPoints = weights.reduce((sum, p) => sum + p, 0);
    let sums = new Set<number>([0]);
    for (const w of weights) {
      const next = new Set<number>(sums);
      for (const s of sums) next.add(s + w);
      sums = next;
    }
    const achievableScores =
      totalPoints > 0
        ? Array.from(
            new Set(Array.from(sums).map((earned) => Number((earned / totalPoints).toFixed(2)))),
          ).sort((a, b) => a - b)
        : [0];
    const quickCutoff = domain === 'D1_CPP_LOGIC' ? 0.75 : 0.85;
    const qualifying = achievableScores.filter((s) => s >= quickCutoff);

    out[domain] = {
      domain,
      questionCount: weights.length,
      totalPoints,
      achievableScores,
      canHitExactHalf: achievableScores.includes(0.5),
      minScoreForQuickReview: qualifying.length > 0 ? qualifying[0]! : null,
    };
  }
  return out;
}

function isQuestionCorrect(
  q: AssessmentQuestionSpec,
  answer: unknown,
  passedCodeIds: Set<string>,
): boolean {
  if (q.type === 'SINGLE_CHOICE') {
    return typeof answer === 'number' && answer === q.correctIndex;
  }
  if (q.type === 'MULTI_SELECT') {
    if (!Array.isArray(answer) || !q.correctIndices) return false;
    const expected = [...q.correctIndices].sort((a, b) => a - b);
    const actual = [...new Set(answer.filter((n): n is number => typeof n === 'number'))].sort(
      (a, b) => a - b,
    );
    return expected.length === actual.length && expected.every((v, idx) => v === actual[idx]);
  }
  if (q.type === 'NUMERIC') {
    if (answer === null || answer === undefined || answer === '' || typeof answer === 'boolean') {
      return false;
    }
    const normalizedStr =
      typeof answer === 'string' && /^[-+]?\d+,\d+$/.test(answer.trim())
        ? answer.trim().replace(',', '.')
        : typeof answer === 'string'
          ? answer.trim()
          : '';
    const parsed =
      typeof answer === 'number'
        ? answer
        : normalizedStr === ''
          ? NaN
          : Number(normalizedStr);
    if (!Number.isFinite(parsed) || q.numericAnswer === undefined) return false;
    const tol = q.numericTolerance ?? 0;
    return Math.abs(parsed - q.numericAnswer) <= tol;
  }
  if (q.type === 'RUBRIC_SELF_REVIEW') {
    return validateRubricSelfReview(answer, q);
  }
  if (q.type === 'CODE_DEBUG') {
    return passedCodeIds.has(q.id);
  }
  return false;
}

export function classifyStandardPlacement(score: number): PlacementDecision {
  const safeScore = Number.isFinite(score) ? score : 0;
  if (safeScore < 0.5) return 'EXTRA_PRACTICE';
  if (safeScore < 0.85) return 'FULL_STUDY';
  return 'QUICK_REVIEW';
}

export function scoreDiagnosticAssessment(input: DiagnosticSubmissionInput): DiagnosticResult {
  const passedCodeIds = new Set(input.passedCodeQuestionIds ?? []);
  const answers = input.answers ?? {};
  const totals: Record<string, { earned: number; possible: number }> = {};

  for (const q of input.questions ?? []) {
    let bucket = totals[q.domain];
    if (!bucket) {
      bucket = { earned: 0, possible: 0 };
      totals[q.domain] = bucket;
    }
    const pts = Number.isFinite(q.points) && q.points > 0 ? q.points : 1;
    bucket.possible += pts;
    if (isQuestionCorrect(q, answers[q.id], passedCodeIds)) {
      bucket.earned += pts;
    }
  }

  const domainScores: Record<string, number> = {};
  for (const domain of Object.keys(DIAGNOSTIC_DOMAIN_LABELS_VI)) {
    const bucket = totals[domain];
    domainScores[domain] =
      bucket && bucket.possible > 0 ? Number((bucket.earned / bucket.possible).toFixed(2)) : 0;
  }

  const d1 = domainScores.D1_CPP_LOGIC ?? 0;
  const d2 = domainScores.D2_PY_SYNTAX ?? 0;
  const d3 = domainScores.D3_CODE_REPAIR ?? 0;

  // C++ Non-Bypass Rule: strong C++ logic NEVER bypasses Python syntax/debugging if D2 < 0.85 or D3 < 0.85.
  let phase1Decision: PlacementDecision;
  if (d2 < 0.5 || d3 < 0.5) {
    phase1Decision = 'EXTRA_PRACTICE';
  } else if (d2 < 0.85 || d3 < 0.85) {
    phase1Decision = 'FULL_STUDY';
  } else {
    // Even if D2 >= 0.85 and D3 >= 0.85 at diagnostic stage, route to QUICK_REVIEW (only full Mastery Gate grants SKIP).
    phase1Decision = 'QUICK_REVIEW';
  }

  const placements: Record<string, PlacementDecision> = {
    D1_CPP_LOGIC: d1 >= 0.75 ? 'QUICK_REVIEW' : 'FULL_STUDY',
    D2_PY_SYNTAX: d2 < 0.5 ? 'EXTRA_PRACTICE' : phase1Decision,
    D3_CODE_REPAIR: d3 < 0.5 ? 'EXTRA_PRACTICE' : phase1Decision,
    D4_GIT_CLI: classifyStandardPlacement(domainScores.D4_GIT_CLI ?? 0),
    D5_MATH_AI: classifyStandardPlacement(domainScores.D5_MATH_AI ?? 0),
    D6_ML_HYGIENE: classifyStandardPlacement(domainScores.D6_ML_HYGIENE ?? 0),
    D7_TECH_ENGLISH: classifyStandardPlacement(domainScores.D7_TECH_ENGLISH ?? 0),
  };

  // Enforce C++ Non-Bypass invariant explicitly on both D2 & D3 Python phase placements
  if (d2 < 0.85 || d3 < 0.85) {
    if (placements.D2_PY_SYNTAX === 'SKIP' || placements.D2_PY_SYNTAX === 'QUICK_REVIEW') {
      placements.D2_PY_SYNTAX = d2 < 0.5 ? 'EXTRA_PRACTICE' : 'FULL_STUDY';
    }
    if (placements.D3_CODE_REPAIR === 'SKIP' || placements.D3_CODE_REPAIR === 'QUICK_REVIEW') {
      placements.D3_CODE_REPAIR = d3 < 0.5 ? 'EXTRA_PRACTICE' : 'FULL_STUDY';
    }
  }

  let aiDependencyRisk: AiDependencyRisk = 'LOW';
  if (
    input.aiHabitSelfReport === 'always_generate_first' ||
    (input.aiHabitSelfReport === 'frequent' && d3 < 0.67)
  ) {
    aiDependencyRisk = 'HIGH';
  } else if (
    input.aiHabitSelfReport === 'frequent' ||
    (input.aiHabitSelfReport === 'occasional' && (d2 < 0.67 || d3 < 0.67))
  ) {
    aiDependencyRisk = 'MEDIUM';
  }

  const extraPracticeCount = Object.values(placements).filter((p) => p === 'EXTRA_PRACTICE').length;
  let estimatedCoreWeeks = 12;
  if (extraPracticeCount >= 4) {
    estimatedCoreWeeks = 14;
  } else if (extraPracticeCount >= 1) {
    estimatedCoreWeeks = 13;
  }

  // QUICK_REVIEW skips basic Phase 1 syntax (p01-01..08) to p01-09, while preserving C++ non-bypass rule when D2/D3 < 0.85
  const recommendedStartingLessonId =
    placements.D2_PY_SYNTAX === 'QUICK_REVIEW' && placements.D3_CODE_REPAIR === 'QUICK_REVIEW'
      ? 'lesson-p01-09'
      : 'lesson-p01-01';

  const safeDuration = Number.isFinite(input.durationMinutes)
    ? Math.max(1, Math.round(input.durationMinutes))
    : 1;

  return {
    assessmentId: 'assess-diag-00',
    completedAt: new Date().toISOString(),
    durationMinutes: safeDuration,
    domainScores,
    aiHabitSelfReport: input.aiHabitSelfReport ?? 'occasional',
    aiDependencyRisk,
    placements,
    recommendedStartingLessonId,
    estimatedCoreWeeks,
  };
}
