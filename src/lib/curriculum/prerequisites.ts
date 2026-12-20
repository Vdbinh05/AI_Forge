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
  isSm2ScheduleDue,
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

export function hasPythonQuickReview(diagnostic?: DiagnosticResult | null): boolean {
  return (
    diagnostic?.placements?.D2_PY_SYNTAX === 'QUICK_REVIEW' &&
    diagnostic?.placements?.D3_CODE_REPAIR === 'QUICK_REVIEW'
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

function isValidNodeId(id: unknown): id is string {
  return typeof id === 'string' && id.trim().length > 0;
}

function hasCompletedNodeId(
  completedIds: ReadonlySet<string> | null | undefined,
  requiredId: unknown,
): boolean {
  if (!isValidNodeId(requiredId) || !completedIds || typeof completedIds.has !== 'function') {
    return false;
  }
  return completedIds.has(requiredId);
}

function stripPartSuffix(id: string): string {
  if (!isValidNodeId(id)) return '';
  return id.split('__part')[0] ?? id;
}

function getEffectiveMissingPrerequisiteIds(
  id: string,
  completedIds?: ReadonlySet<string> | null,
): string[] {
  const baseId = stripPartSuffix(id);
  if (!baseId) return ['__invalid_node__'];
  const altSets = ALTERNATIVE_PREREQUISITE_SETS[baseId];
  if (altSets && altSets.length > 0) {
    let bestMissing: string[] | null = null;
    for (const reqSet of altSets) {
      const missing = reqSet
        .map((reqId) => (isValidNodeId(reqId) ? reqId : '__invalid_prerequisite__'))
        .filter((requiredId) => !hasCompletedNodeId(completedIds, requiredId));
      if (missing.length === 0) return [];
      if (bestMissing === null || missing.length < bestMissing.length) {
        bestMissing = missing;
      }
    }
    return bestMissing ?? [];
  }
  return (nodesById.get(baseId)?.prerequisites ?? [])
    .map((reqId) => (isValidNodeId(reqId) ? reqId : '__invalid_prerequisite__'))
    .filter((requiredId) => !hasCompletedNodeId(completedIds, requiredId));
}

export function getLessonMasteryGateId(lessonId: string): string | undefined {
  const phaseId = phaseByLesson.get(stripPartSuffix(lessonId));
  return phaseId ? gateByPhase.get(phaseId) : undefined;
}

export function getMissingPrerequisites(
  id: string,
  completedIds: ReadonlySet<string> | null | undefined = new Set(),
) {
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

export function findActionablePrerequisiteId(
  targetId: string,
  completedIds: ReadonlySet<string> | null | undefined = new Set(),
): string | null {
  const startBase = stripPartSuffix(targetId);
  if (!startBase || !nodesById.has(startBase)) return null;

  const visited = new Set<string>([startBase]);
  const queue: string[] = [...getEffectiveMissingPrerequisiteIds(startBase, completedIds)];

  while (queue.length > 0) {
    const currentId = queue.shift()!;
    if (!isValidNodeId(currentId) || visited.has(currentId)) {
      continue;
    }
    visited.add(currentId);
    if (!nodesById.has(currentId) || hasCompletedNodeId(completedIds, currentId)) {
      continue;
    }
    const missingForCurrent = getEffectiveMissingPrerequisiteIds(currentId, completedIds);
    if (missingForCurrent.length === 0) {
      return currentId;
    }
    for (const nextReq of missingForCurrent) {
      if (isValidNodeId(nextReq) && !visited.has(nextReq)) {
        queue.push(nextReq);
      }
    }
  }
  return null;
}

export function getCurriculumActivityHref(id: string): string {
  const baseId = stripPartSuffix(id);
  if (!baseId) {
    return '/roadmap';
  }
  if (baseId.startsWith('review-')) {
    return '/notes';
  }
  if (KNOWN_PRACTICE_DRILL_IDS.has(baseId) || baseId.startsWith('drill-')) {
    return `/practice/${baseId}`;
  }
  return nodesById.get(baseId)?.href ?? '/roadmap';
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
  referenceRevealedProjectIds?: ReadonlySet<string>;
  nowIso?: string;
}

function getStoredVerifiedCodeIds(
  questions: AssessmentQuestionSpec[],
  result: AssessmentResult,
  legacyDiagnostic = false,
) {
  const safeAnswers =
    result && typeof result.answers === 'object' && result.answers !== null
      ? result.answers
      : {};
  return questions
    .filter((question) => {
      if (question.type !== 'CODE_DEBUG') return false;
      const code = safeAnswers[question.id];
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
  if (!result || !isValidNodeId(result.assessmentId)) return [];
  const rules = gradingRulesById.get(result.assessmentId);
  if (!rules) return [];
  const safeAnswers =
    typeof result.answers === 'object' && result.answers !== null ? result.answers : {};
  const grade = gradeAssessmentSubmission({
    assessment: { ...rules, kind: 'MASTERY_GATE' },
    answers: safeAnswers,
    passedCodeQuestionIds: getStoredVerifiedCodeIds(rules.questions, result),
  });
  return [
    {
      ...result,
      answers: safeAnswers,
      score: grade.score,
      domainBreakdown: grade.domainBreakdown,
      passed: result.passed === true && grade.passed,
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
  for (const state of Array.isArray(exerciseStates) ? exerciseStates : []) {
    if (!state || !isValidNodeId(state.exerciseId)) continue;
    if (state.usedSolutionReveal === true || (state.wrongChoiceAttempts ?? 0) > 0) {
      tainted.add(state.exerciseId);
    }
  }
  for (const attempt of Array.isArray(codingAttempts) ? codingAttempts : []) {
    if (!attempt || !isValidNodeId(attempt.exerciseId)) continue;
    if (attempt.usedSolutionReveal === true) {
      tainted.add(attempt.exerciseId);
    }
  }
  return tainted;
}

function groupExerciseStatesByLesson(
  rawStates: readonly ExerciseInteractionState[] | undefined,
): {
  validStates: ExerciseInteractionState[];
  byLesson: Map<string, ExerciseInteractionState[]>;
} {
  const validStates: ExerciseInteractionState[] = [];
  const byLesson = new Map<string, ExerciseInteractionState[]>();
  for (const st of Array.isArray(rawStates) ? rawStates : []) {
    if (!st || !isValidNodeId(st.exerciseId)) continue;
    const mappedLessonId = exercises.get(st.exerciseId)?.[0] ?? st.lessonId;
    validStates.push(st);
    if (isValidNodeId(mappedLessonId)) {
      const list = byLesson.get(mappedLessonId) ?? [];
      list.push(st);
      byLesson.set(mappedLessonId, list);
    }
  }
  return { validStates, byLesson };
}

export function resolveCurriculumProgress(evidence: CurriculumEvidence) {
  const rawCodingAttempts = Array.isArray(evidence?.codingAttempts) ? evidence.codingAttempts : [];
  const rawAssessmentResults = Array.isArray(evidence?.assessmentResults)
    ? evidence.assessmentResults.filter(
        (r): r is AssessmentResult => Boolean(r && isValidNodeId(r.assessmentId)),
      )
    : [];
  const rawProjectMilestones = Array.isArray(evidence?.projectMilestones)
    ? evidence.projectMilestones.filter(
        (m): m is ProjectMilestoneProgress =>
          Boolean(m && isValidNodeId(m.projectId) && isValidNodeId(m.milestoneId)),
      )
    : [];
  const rawCompletedProjectIds = Array.isArray(evidence?.completedProjectIds)
    ? evidence.completedProjectIds.filter((id): id is string => isValidNodeId(id))
    : [];
  const codingAttempts = rawCodingAttempts.filter(
    (attempt): attempt is CodingAttempt =>
      Boolean(
        attempt &&
          isValidNodeId(attempt.exerciseId) &&
          isValidNodeId(attempt.lessonId) &&
          typeof attempt.passed === 'boolean' &&
          exercises.get(attempt.exerciseId)?.[0] === attempt.lessonId &&
          (!attempt.passed ||
            (typeof attempt.totalTests === 'number' &&
              attempt.totalTests > 0 &&
              attempt.passedTests === attempt.totalTests)),
      ),
  );

  const { validStates: exerciseStates, byLesson: exerciseStatesByLesson } =
    groupExerciseStatesByLesson(evidence?.exerciseStates);
  const taintedExerciseIds = buildTaintedExerciseSet(codingAttempts, exerciseStates);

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
      exerciseStates: exerciseStatesByLesson.get(lesson.id) ?? [],
    });
    const allCorePassed =
      coreIds.length > 0 ? coreIds.every((id) => passedIds.has(id)) : passedIds.size > 0;
    if (allCorePassed) {
      availableEvidence.add(lesson.id);
    }
  }

  const gradedResults = rawAssessmentResults.flatMap(gradeHistoricalAssessment);
  const passedResults = gradedResults.filter((result) => result.passed === true);
  for (const result of passedResults) availableEvidence.add(result.assessmentId);
  const diagnosticHistory = rawAssessmentResults
    .filter(
      (result) =>
        result.assessmentId === DIAGNOSTIC_ID &&
        typeof result.completedAt === 'string' &&
        result.completedAt.trim().length > 0,
    )
    .sort((a, b) => a.completedAt.localeCompare(b.completedAt));
  if (evidence?.diagnosticResult?.assessmentId === DIAGNOSTIC_ID || diagnosticHistory.length > 0) {
    availableEvidence.add(DIAGNOSTIC_ID);
  }

  const hadQuickReview =
    diagnosticHistory.length > 0
      ? diagnosticHistory.some((result) =>
          hasPythonQuickReview(
            scoreHistoricalDiagnostic(
              result,
              evidence?.diagnosticResult?.aiHabitSelfReport ?? 'never',
            ),
          ),
        )
      : hasPythonQuickReview(evidence?.diagnosticResult) &&
        (evidence?.diagnosticResult?.domainScores?.D2_PY_SYNTAX ?? 0) >= 0.85 &&
        (evidence?.diagnosticResult?.domainScores?.D3_CODE_REPAIR ?? 0) >= 0.85;
  if (hadQuickReview) {
    for (const id of PHASE1_QUICK_REVIEW_SKIP_IDS) availableEvidence.add(id);
  }

  const doneMilestones = new Set(
    rawProjectMilestones
      .filter((milestone) => milestone.completed === true)
      .map(({ projectId, milestoneId }) => `${projectId}::${milestoneId}`),
  );
  for (const project of rawCompletedProjectIds) {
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

  const nowIso = evidence?.nowIso ?? new Date().toISOString();
  const hasReviewSchedulesTable = Array.isArray(evidence?.reviewSchedules);
  const overdueReviewItemIds = new Set<string>();
  if (hasReviewSchedulesTable) {
    for (const rev of evidence.reviewSchedules!) {
      if (
        rev &&
        isValidNodeId(rev.itemId) &&
        typeof rev.dueAt === 'string' &&
        rev.dueAt.trim().length > 0 &&
        isSm2ScheduleDue(rev.dueAt, nowIso)
      ) {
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
    exerciseStates,
    taintedExerciseIds,
    hasReviewSchedulesTable,
    overdueReviewItemIds,
    referenceRevealedProjectIds: evidence?.referenceRevealedProjectIds,
  };
}

export function deriveLessonProgress(
  savedProgress: LessonProgress[],
  resolved: ReturnType<typeof resolveCurriculumProgress>,
): LessonProgress[] {
  const {
    completedRefIds,
    codingAttempts,
    exerciseStates,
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
  const { byLesson: exerciseStatesByLesson } = groupExerciseStatesByLesson(exerciseStates);
  const validSavedProgress = (Array.isArray(savedProgress) ? savedProgress : []).filter(
    (p): p is LessonProgress => Boolean(p && isValidNodeId(p.lessonId)),
  );
  return validSavedProgress.map((progress) => {
    // Preserve historical unknown/deprecated lesson records without erasing history,
    // marking previously MASTERED deprecated records as REVIEW_NEEDED so the learner knows to review.
    if (!phaseByLesson.has(progress.lessonId)) {
      return {
        ...progress,
        masteryState:
          progress.masteryState === 'MASTERED' ? 'REVIEW_NEEDED' : progress.masteryState,
      };
    }

    const gateId =
      getLessonMasteryGateId(progress.lessonId) ??
      (progress.lessonId === 'lesson-p00-01' ? DIAGNOSTIC_ID : undefined);
    const passedGateAssessment = Boolean(
      gateId &&
        completedRefIds.has(gateId) &&
        getMissingPrerequisites(progress.lessonId, completedRefIds).length === 0,
    );
    const attempts = attemptsByLesson.get(progress.lessonId) ?? [];
    const lessonStates = exerciseStatesByLesson.get(progress.lessonId) ?? [];
    const requiredIds = getLessonCoreRequiredExerciseIds(progress.lessonId);
    const variantsMap = getLessonVariantsMap(progress.lessonId);
    const { passedIds, independentPassedIds } = computeEffectiveLessonExerciseSets({
      attemptsForLesson: attempts,
      taintedExerciseIds,
      variantsByOriginal: variantsMap,
      requiredExerciseIds: requiredIds,
      exerciseStates: lessonStates,
      passedGateAssessment,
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
        passedGateAssessment,
        hasOverdueReview: isOverdueFromSchedule,
        taintedExerciseIds,
        variantsByOriginal: variantsMap,
        exerciseStates: lessonStates,
      }),
    };
  });
}

export function deriveSkillEvidence({
  completedRefIds,
  codingAttempts,
  exerciseStates,
  officialAssessmentResults,
  taintedExerciseIds,
  referenceRevealedProjectIds,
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
  const { byLesson: exerciseStatesByLesson } = groupExerciseStatesByLesson(exerciseStates);
  const redeemedExerciseIds = new Set<string>();
  for (const [lessonId, lessonAttempts] of attemptsByLesson.entries()) {
    const gateId =
      getLessonMasteryGateId(lessonId) ??
      (lessonId === 'lesson-p00-01' ? DIAGNOSTIC_ID : undefined);
    const passedGateAssessment = Boolean(
      gateId &&
        completedRefIds.has(gateId) &&
        getMissingPrerequisites(lessonId, completedRefIds).length === 0,
    );
    const { independentPassedIds } = computeEffectiveLessonExerciseSets({
      attemptsForLesson: lessonAttempts,
      taintedExerciseIds,
      variantsByOriginal: getLessonVariantsMap(lessonId),
      requiredExerciseIds: getLessonCoreRequiredExerciseIds(lessonId),
      exerciseStates: exerciseStatesByLesson.get(lessonId) ?? [],
      passedGateAssessment,
    });
    for (const exId of independentPassedIds) redeemedExerciseIds.add(exId);
  }

  const completedProjectIds = GRAPH_PROJECTS.filter((project) =>
    completedRefIds.has(project.id),
  ).map((project) => project.id);
  const skillAssessmentResults: AssessmentResult[] = completedRefIds.has(DIAGNOSTIC_ID)
    ? [
        ...officialAssessmentResults,
        {
          id: 'resolved-diag-00',
          assessmentId: DIAGNOSTIC_ID,
          score: 1,
          passed: true,
          examMode: false,
          domainBreakdown: {},
          answers: {},
          completedAt: '1970-01-01T00:00:00.000Z',
        },
      ]
    : officialAssessmentResults;
  return SKILLS.map(({ id }) =>
    aggregateSkillEvidence({
      skillId: id,
      attempts,
      assessmentResults: skillAssessmentResults,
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
      referenceRevealedProjectIds,
    }),
  );
}
