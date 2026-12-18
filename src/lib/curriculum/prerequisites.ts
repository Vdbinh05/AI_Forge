import evidenceIndex from '../../../content/curriculum/EVIDENCE_INDEX.json';
import {
  GRAPH_ASSESSMENTS,
  GRAPH_LESSONS,
  GRAPH_PROJECTS,
  SKILLS,
  getAssessmentSpec,
  type AssessmentQuestionSpec,
  type AssessmentSpec,
} from '@/lib/content/curriculum';
import {
  aggregateSkillEvidence,
  computeEffectiveLessonExerciseSets,
  computeLessonMasteryState,
  gradeAssessmentSubmission,
} from '@/lib/assessments/mastery';
import { sha256Hex } from '@/lib/code-runner/localReceipt';
import { scoreDiagnosticAssessment } from '@/lib/diagnostic/scorer';
import type {
  AssessmentResult,
  CodingAttempt,
  DiagnosticResult,
  ExerciseInteractionState,
  LessonProgress,
  ProjectMilestoneProgress,
  ReviewSchedule,
} from '@/types/domain';

const DIAGNOSTIC_ID = 'assess-diag-00';
const diagnosticQuestions = getAssessmentSpec(DIAGNOSTIC_ID)?.questions ?? [];
export const PHASE1_QUICK_REVIEW_SKIP_IDS = new Set([
  'lesson-p01-01',
  'lesson-p01-02',
  'lesson-p01-03',
  'lesson-p01-04',
  'lesson-p01-05',
  'lesson-p01-06',
  'lesson-p01-07',
  'lesson-p01-08',
]);

type CurriculumNode = {
  id: string;
  titleVi: string;
  prerequisites: string[];
  href: string;
};

type ExerciseIndexTuple = [
  lessonId: string,
  skillIds: string[],
  titleVi?: string,
  level?: string,
  modality?: string,
  variantOfExerciseId?: string | null,
];

const curriculumNodes = [
  ...GRAPH_LESSONS.map((node) => ({ ...node, href: `/learn/${node.id}` })),
  ...GRAPH_ASSESSMENTS.map((node) => ({
    ...node,
    href: node.id === DIAGNOSTIC_ID ? '/onboarding' : `/assessments/${node.id}`,
  })),
  ...GRAPH_PROJECTS.map((node) => ({ ...node, href: `/projects/${node.id}` })),
];
const nodesById = new Map<string, CurriculumNode>(curriculumNodes.map((node) => [node.id, node]));
const gradingRulesById = new Map(
  Object.entries(evidenceIndex.assessments) as unknown as [
    string,
    Pick<AssessmentSpec, 'phaseId' | 'passThreshold' | 'questions'>,
  ][],
);
const gateByPhase = new Map([...gradingRulesById].map(([id, { phaseId }]) => [phaseId, id]));
const phaseByLesson = new Map(GRAPH_LESSONS.map((lesson) => [lesson.id, lesson.phaseId]));
const exercises = new Map<string, ExerciseIndexTuple>(
  Object.entries(evidenceIndex.exercises) as unknown as [string, ExerciseIndexTuple][],
);
const exerciseIdsByLesson = new Map<string, string[]>();
const variantsByLesson = new Map<string, Record<string, string[]>>();
const exerciseIdsBySkill = new Map<string, string[]>();
for (const [id, [lessonId, skillIds, , , , variantOf]] of exercises) {
  if (!variantOf) {
    exerciseIdsByLesson.set(lessonId, [...(exerciseIdsByLesson.get(lessonId) ?? []), id]);
  } else {
    const mapForLesson = variantsByLesson.get(lessonId) ?? {};
    mapForLesson[variantOf] = [...(mapForLesson[variantOf] ?? []), id];
    variantsByLesson.set(lessonId, mapForLesson);
  }
  for (const skillId of skillIds) {
    exerciseIdsBySkill.set(skillId, [...(exerciseIdsBySkill.get(skillId) ?? []), id]);
  }
}

export function getLessonCoreRequiredExerciseIds(lessonId: string): string[] {
  return exerciseIdsByLesson.get(lessonId) ?? [];
}

export function getLessonVariantsMap(lessonId: string): Record<string, string[]> {
  return variantsByLesson.get(lessonId) ?? {};
}

export function hasPythonQuickReview(diagnostic: DiagnosticResult | null): boolean {
  return (
    diagnostic?.placements.D2_PY_SYNTAX === 'QUICK_REVIEW' &&
    diagnostic.placements.D3_CODE_REPAIR === 'QUICK_REVIEW'
  );
}

const ALTERNATIVE_PREREQUISITE_SETS: Record<string, readonly (readonly string[])[]> = {
  // Data Analyst branch schedules lesson-eng-08 immediately after shared Phase 0-2 foundation
  // (lesson-eng-04 + assess-p02-mastery) without requiring Phase 3-4 AI/ML gates.
  'lesson-eng-08': [
    ['lesson-eng-07', 'lesson-p04-08'],
    ['lesson-eng-04', 'assess-p02-mastery'],
  ],
};

const KNOWN_PRACTICE_DRILL_IDS = new Set([
  'drill-math-linalg',
  'drill-math-calculus-grad',
  'drill-math-prob-stats-metrics',
  'drill-p01-refs-memory',
  'drill-p01-collections-debug',
  'drill-p01-traceback-lab',
  'drill-p02-git-venv',
  'drill-p03-vector-grad',
  'drill-p04-leakage-audit',
  'drill-eng-glossary',
  'drill-da-sql-join-grain',
  'drill-da-ab-stats',
]);

function stripPartSuffix(id: string): string {
  return id.split('__part')[0] ?? id;
}

function getEffectiveMissingPrerequisiteIds(
  id: string,
  completedIds: ReadonlySet<string>,
): string[] {
  const baseId = stripPartSuffix(id);
  const altSets = ALTERNATIVE_PREREQUISITE_SETS[baseId];
  if (altSets && altSets.length > 0) {
    let bestMissing: string[] | null = null;
    for (const reqSet of altSets) {
      const missing = reqSet.filter((requiredId) => !completedIds.has(requiredId));
      if (missing.length === 0) return [];
      if (bestMissing === null || missing.length < bestMissing.length) {
        bestMissing = missing;
      }
    }
    return bestMissing ?? [];
  }
  return (nodesById.get(baseId)?.prerequisites ?? []).filter(
    (requiredId) => !completedIds.has(requiredId),
  );
}

export function getLessonMasteryGateId(lessonId: string): string | undefined {
  const phaseId = phaseByLesson.get(stripPartSuffix(lessonId));
  return phaseId ? gateByPhase.get(phaseId) : undefined;
}

export function getMissingPrerequisites(id: string, completedIds: ReadonlySet<string>) {
  return getEffectiveMissingPrerequisiteIds(id, completedIds).map(
    (requiredId) =>
      nodesById.get(requiredId) ?? {
        id: requiredId,
        titleVi: requiredId,
        prerequisites: [],
        href: '/roadmap',
      },
  );
}

export function getCurriculumActivityHref(id: string): string {
  const baseId = stripPartSuffix(id);
  if (baseId.startsWith('review-')) {
    return '/notes';
  }
  if (KNOWN_PRACTICE_DRILL_IDS.has(baseId) || baseId.startsWith('drill-')) {
    return `/practice/${baseId}`;
  }
  return nodesById.get(baseId)?.href ?? '/practice';
}

export interface CurriculumEvidence {
  lessonProgress: LessonProgress[];
  codingAttempts: CodingAttempt[];
  assessmentResults: AssessmentResult[];
  projectMilestones: ProjectMilestoneProgress[];
  completedProjectIds: string[];
  diagnosticResult: DiagnosticResult | null;
  exerciseStates?: ExerciseInteractionState[];
  reviewSchedules?: ReviewSchedule[];
  nowIso?: string;
}

function getStoredVerifiedCodeIds(
  questions: AssessmentQuestionSpec[],
  result: AssessmentResult,
  legacyDiagnostic = false,
) {
  return questions
    .filter((question) => {
      if (question.type !== 'CODE_DEBUG') return false;
      const code = result.answers[question.id];
      if (legacyDiagnostic && result.codeQuestionDigests === undefined && code === true) return true;
      if (typeof code !== 'string' || code.trim().length === 0) return false;
      return (
        result.codeQuestionDigests === undefined ||
        result.codeQuestionDigests[question.id] === sha256Hex(code)
      );
    })
    .map((question) => question.id);
}

function gradeHistoricalAssessment(result: AssessmentResult): AssessmentResult[] {
  const rules = gradingRulesById.get(result.assessmentId);
  if (!rules) return [];
  const grade = gradeAssessmentSubmission({
    assessment: { ...rules, kind: 'MASTERY_GATE' },
    answers: result.answers,
    passedCodeQuestionIds: getStoredVerifiedCodeIds(rules.questions, result),
  });
  return [
    {
      ...result,
      score: grade.score,
      domainBreakdown: grade.domainBreakdown,
      passed: result.passed && grade.passed,
    },
  ];
}

function scoreHistoricalDiagnostic(
  result: AssessmentResult,
  fallbackHabit: DiagnosticResult['aiHabitSelfReport'] = 'never',
) {
  const answers = { ...result.answers };
  for (const question of diagnosticQuestions) {
    if (question.type === 'CODE_DEBUG') delete answers[question.id];
  }
  return scoreDiagnosticAssessment({
    questions: diagnosticQuestions,
    answers,
    passedCodeQuestionIds: getStoredVerifiedCodeIds(diagnosticQuestions, result, true),
    aiHabitSelfReport: fallbackHabit,
    durationMinutes: 1,
  });
}

export function buildTaintedExerciseSet(
  codingAttempts: CodingAttempt[],
  exerciseStates: ExerciseInteractionState[] = [],
): Set<string> {
  const tainted = new Set<string>();
  for (const state of exerciseStates) {
    if (state.usedSolutionReveal || state.wrongChoiceAttempts > 0) {
      tainted.add(state.exerciseId);
    }
  }
  for (const attempt of codingAttempts) {
    if (attempt.usedSolutionReveal) {
      tainted.add(attempt.exerciseId);
    }
  }
  return tainted;
}

export function resolveCurriculumProgress(evidence: CurriculumEvidence) {
  const codingAttempts = evidence.codingAttempts.filter(
    (attempt) =>
      exercises.get(attempt.exerciseId)?.[0] === attempt.lessonId &&
      (!attempt.passed || (attempt.totalTests > 0 && attempt.passedTests === attempt.totalTests)),
  );

  const taintedExerciseIds = buildTaintedExerciseSet(codingAttempts, evidence.exerciseStates ?? []);

  const attemptsByLesson = new Map<string, CodingAttempt[]>();
  for (const attempt of codingAttempts) {
    const list = attemptsByLesson.get(attempt.lessonId) ?? [];
    list.push(attempt);
    attemptsByLesson.set(attempt.lessonId, list);
  }

  const availableEvidence = new Set<string>();
  for (const lesson of GRAPH_LESSONS) {
    const coreIds = getLessonCoreRequiredExerciseIds(lesson.id);
    const lessonAttempts = attemptsByLesson.get(lesson.id) ?? [];
    if (lessonAttempts.length === 0) continue;
    const { passedIds } = computeEffectiveLessonExerciseSets({
      attemptsForLesson: lessonAttempts,
      taintedExerciseIds,
      variantsByOriginal: getLessonVariantsMap(lesson.id),
      requiredExerciseIds: coreIds,
    });
    const allCorePassed =
      coreIds.length > 0 ? coreIds.every((id) => passedIds.has(id)) : passedIds.size > 0;
    if (allCorePassed) {
      availableEvidence.add(lesson.id);
    }
  }

  const gradedResults = evidence.assessmentResults.flatMap(gradeHistoricalAssessment);
  const passedResults = gradedResults.filter((result) => result.passed);
  for (const result of passedResults) availableEvidence.add(result.assessmentId);
  const diagnosticHistory = evidence.assessmentResults
    .filter((result) => result.assessmentId === DIAGNOSTIC_ID)
    .sort((a, b) => a.completedAt.localeCompare(b.completedAt));
  if (evidence.diagnosticResult?.assessmentId === DIAGNOSTIC_ID || diagnosticHistory.length > 0) {
    availableEvidence.add(DIAGNOSTIC_ID);
  }

  const hadQuickReview =
    diagnosticHistory.length > 0
      ? diagnosticHistory.some((result) =>
          hasPythonQuickReview(
            scoreHistoricalDiagnostic(
              result,
              evidence.diagnosticResult?.aiHabitSelfReport ?? 'never',
            ),
          ),
        )
    : hasPythonQuickReview(evidence.diagnosticResult) &&
      (evidence.diagnosticResult?.domainScores.D2_PY_SYNTAX ?? 0) >= 0.85 &&
      (evidence.diagnosticResult?.domainScores.D3_CODE_REPAIR ?? 0) >= 0.85;
  if (hadQuickReview) {
    for (const id of PHASE1_QUICK_REVIEW_SKIP_IDS) availableEvidence.add(id);
  }

  const doneMilestones = new Set(
    evidence.projectMilestones
      .filter((milestone) => milestone.completed)
      .map(({ projectId, milestoneId }) => `${projectId}::${milestoneId}`),
  );
  for (const project of evidence.completedProjectIds) {
    const milestones = (evidenceIndex.projectMilestones as Record<string, string[]>)[project];
    if (milestones?.length && milestones.every((id) => doneMilestones.has(`${project}::${id}`))) {
      availableEvidence.add(project);
    }
  }

  const completedRefIds = new Set<string>();
  let changed = true;
  while (changed) {
    changed = false;
    for (const { id } of curriculumNodes) {
      if (
        !completedRefIds.has(id) &&
        availableEvidence.has(id) &&
        getEffectiveMissingPrerequisiteIds(id, completedRefIds).length === 0
      ) {
        completedRefIds.add(id);
        changed = true;
      }
    }
  }

  const nowIso = evidence.nowIso ?? new Date().toISOString();
  const hasReviewSchedulesTable = Array.isArray(evidence.reviewSchedules);
  const overdueReviewItemIds = new Set<string>();
  if (hasReviewSchedulesTable) {
    for (const rev of evidence.reviewSchedules!) {
      if (rev.dueAt <= nowIso) {
        overdueReviewItemIds.add(rev.itemId);
      }
    }
  }

  return {
    completedRefIds,
    quickReviewCredit: hadQuickReview,
    officialAssessmentResults: passedResults.filter((result) =>
      completedRefIds.has(result.assessmentId),
    ),
    diagnosticHistory,
    eligibleAssessmentHistory: gradedResults.filter(
      (result) => getMissingPrerequisites(result.assessmentId, completedRefIds).length === 0,
    ),
    codingAttempts,
    taintedExerciseIds,
    hasReviewSchedulesTable,
    overdueReviewItemIds,
  };
}

export function deriveLessonProgress(
  savedProgress: LessonProgress[],
  resolved: ReturnType<typeof resolveCurriculumProgress>,
): LessonProgress[] {
  const {
    completedRefIds,
    codingAttempts,
    taintedExerciseIds,
    hasReviewSchedulesTable,
    overdueReviewItemIds,
  } = resolved;
  const attemptsByLesson = new Map<string, CodingAttempt[]>();
  for (const attempt of codingAttempts) {
    const attempts = attemptsByLesson.get(attempt.lessonId) ?? [];
    attempts.push(attempt);
    attemptsByLesson.set(attempt.lessonId, attempts);
  }
  return savedProgress.map((progress) => {
    // Preserve historical unknown/deprecated lesson records without erasing history,
    // marking previously MASTERED deprecated records as REVIEW_NEEDED so the learner knows to review.
    if (!phaseByLesson.has(progress.lessonId)) {
      return {
        ...progress,
        masteryState:
          progress.masteryState === 'MASTERED' ? 'REVIEW_NEEDED' : progress.masteryState,
      };
    }

    const gateId = getLessonMasteryGateId(progress.lessonId);
    const attempts = attemptsByLesson.get(progress.lessonId) ?? [];
    const requiredIds = getLessonCoreRequiredExerciseIds(progress.lessonId);
    const variantsMap = getLessonVariantsMap(progress.lessonId);
    const { passedIds, independentPassedIds } = computeEffectiveLessonExerciseSets({
      attemptsForLesson: attempts,
      taintedExerciseIds,
      variantsByOriginal: variantsMap,
      requiredExerciseIds: requiredIds,
    });

    const isOverdueFromSchedule = hasReviewSchedulesTable
      ? overdueReviewItemIds.has(progress.lessonId) ||
        Boolean(gateId && overdueReviewItemIds.has(gateId))
      : progress.masteryState === 'REVIEW_NEEDED';

    return {
      ...progress,
      passedExerciseIds: Array.from(passedIds),
      independentSolveExerciseIds: Array.from(independentPassedIds),
      masteryState: computeLessonMasteryState({
        viewedAt: progress.viewedAt,
        completedReading: progress.completedReading,
        attemptsForLesson: attempts,
        requiredExerciseIds: requiredIds,
        passedGateAssessment: Boolean(
          gateId &&
            completedRefIds.has(gateId) &&
            getMissingPrerequisites(progress.lessonId, completedRefIds).length === 0,
        ),
        hasOverdueReview: isOverdueFromSchedule,
        taintedExerciseIds,
        variantsByOriginal: variantsMap,
      }),
    };
  });
}

export function deriveSkillEvidence({
  completedRefIds,
  codingAttempts,
  officialAssessmentResults,
  taintedExerciseIds,
}: ReturnType<typeof resolveCurriculumProgress>) {
  const attempts = codingAttempts.filter(
    (attempt) => getMissingPrerequisites(attempt.lessonId, completedRefIds).length === 0,
  );
  const attemptsByLesson = new Map<string, CodingAttempt[]>();
  for (const attempt of attempts) {
    const list = attemptsByLesson.get(attempt.lessonId) ?? [];
    list.push(attempt);
    attemptsByLesson.set(attempt.lessonId, list);
  }
  const redeemedExerciseIds = new Set<string>();
  for (const [lessonId, lessonAttempts] of attemptsByLesson.entries()) {
    const { independentPassedIds } = computeEffectiveLessonExerciseSets({
      attemptsForLesson: lessonAttempts,
      taintedExerciseIds,
      variantsByOriginal: getLessonVariantsMap(lessonId),
      requiredExerciseIds: getLessonCoreRequiredExerciseIds(lessonId),
    });
    for (const exId of independentPassedIds) redeemedExerciseIds.add(exId);
  }

  const completedProjectIds = GRAPH_PROJECTS.filter((project) =>
    completedRefIds.has(project.id),
  ).map((project) => project.id);
  return SKILLS.map(({ id }) =>
    aggregateSkillEvidence({
      skillId: id,
      attempts,
      assessmentResults: officialAssessmentResults,
      completedProjectIds,
      linkedExerciseIds: exerciseIdsBySkill.get(id) ?? [],
      linkedAssessmentIds: GRAPH_ASSESSMENTS.filter((assessment) =>
        assessment.skillIds.includes(id),
      ).map((assessment) => assessment.id),
      linkedProjectIds: GRAPH_PROJECTS.filter((project) => project.skillIds.includes(id)).map(
        (project) => project.id,
      ),
      taintedExerciseIds,
      redeemedExerciseIds,
    }),
  );
}
