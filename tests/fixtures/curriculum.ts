import graph from '../../content/curriculum/CURRICULUM_GRAPH.json';
import evidenceIndex from '../../content/curriculum/EVIDENCE_INDEX.json';
import assessments from '../../content/assessments/ASSESSMENTS.json';
import middleAssessments from '../../content/assessments/phase-03-06.json';
import advancedAssessments from '../../content/assessments/phase-07-11-tracks.json';
import trackDaAssessments from '../../content/assessments/track-da.json';
import type {
  AssessmentResult,
  CodingAttempt,
  LessonProgress,
  ProjectMilestoneProgress,
} from '../../src/types/domain';

const lessonIds = new Set(graph.nodes.map((lesson) => lesson.id));
const projectIds = new Set(graph.projects.map((project) => project.id));
const nodes = new Map([...graph.nodes, ...graph.assessments, ...graph.projects]
  .map((node) => [node.id, node]));
const timestamp = '2026-12-02T00:00:00.000Z';
const specs = [...assessments.assessments, ...middleAssessments.assessments, ...advancedAssessments.assessments, ...trackDaAssessments.assessments];
const lessonExercises: Record<string, { core: string[] }> = {};
for (const [exId, meta] of Object.entries(
  evidenceIndex.exercises as unknown as Record<string, [string, string[], string, string, string, string?]>,
)) {
  if (!meta[5]) {
    const entry = lessonExercises[meta[0]] ?? { core: [] };
    entry.core.push(exId);
    lessonExercises[meta[0]] = entry;
  }
}

export function priorCurriculumEvidence(targetId: string, omitMilestoneId?: string) {
  const prerequisites = new Set<string>();
  function visit(id: string) {
    for (const requiredId of nodes.get(id)?.prerequisites ?? []) {
      if (prerequisites.has(requiredId)) continue;
      prerequisites.add(requiredId);
      visit(requiredId);
    }
  }
  visit(targetId);

  const lessonProgress: LessonProgress[] = [];
  const codingAttempts: CodingAttempt[] = [];
  const assessmentResults: AssessmentResult[] = [];
  const projectMilestones: ProjectMilestoneProgress[] = [];
  const completedProjectIds: string[] = [];

  for (const id of prerequisites) {
    if (lessonIds.has(id)) {
      const coreExerciseIds = lessonExercises[id]?.core ?? [];
      for (const exerciseId of coreExerciseIds) {
        codingAttempts.push({
          id: `fixture-att-${exerciseId}`,
          exerciseId,
          lessonId: id,
          code: '# fixture independent pass',
          passed: true,
          passedTests: 1,
          totalTests: 1,
          stdout: '',
          stderr: '',
          maxHintLevelUsed: 0,
          usedSolutionReveal: false,
          durationMs: 1,
          createdAt: timestamp,
        });
      }
      lessonProgress.push({
        lessonId: id,
        masteryState: 'PRACTICED',
        viewedAt: timestamp,
        completedReading: true,
        bookmarked: false,
        noteMarkdown: '',
        passedExerciseIds: [...coreExerciseIds],
        independentSolveExerciseIds: [...coreExerciseIds],
        lastScore: 1,
        updatedAt: timestamp,
      });
    } else if (projectIds.has(id)) {
      completedProjectIds.push(id);
      for (const milestoneId of (evidenceIndex.projectMilestones as Record<string, string[]>)[id] ?? []) {
        if (milestoneId === omitMilestoneId) continue;
        projectMilestones.push({
          id: `${id}::${milestoneId}`,
          projectId: id,
          milestoneId,
          completed: true,
          completedAt: timestamp,
        });
      }
    } else {
      const spec = specs.find((assessment) => assessment.id === id);
      if (!spec) throw new Error(`Unknown test fixture assessment ${id}`);
      assessmentResults.push({
        id: `fixture-${id}`,
        assessmentId: id,
        score: 1,
        passed: true,
        examMode: spec.examModeDefault,
        domainBreakdown: {},
        answers: Object.fromEntries(spec.questions.map((question) => {
          const expectsEnglish =
            'promptMarkdownVi' in question &&
            typeof question.promptMarkdownVi === 'string' &&
            /viết\s+bằng\s+tiếng\s+anh/i.test(question.promptMarkdownVi);
          const answer = 'correctIndex' in question ? question.correctIndex
            : 'correctIndices' in question ? question.correctIndices
            : 'numericAnswer' in question ? question.numericAnswer
            : 'referenceSolution' in question ? question.referenceSolution
            : 'rubricChecklistVi' in question
              ? expectsEnglish
                ? 'Because the RTX 4060 Laptop GPU has an 8 GB VRAM memory constraint, enabling fp16 AMP reduced peak VRAM usage to 5.1 GB while maintaining 91.2% F1.'
                : `${question.rubricChecklistVi?.join('. ')}. Vì cơ chế này giúp ngăn rò rỉ dữ liệu và đảm bảo kết quả kiểm tra chính xác.`
              : undefined;
          return [question.id, answer];
        })),
        completedAt: timestamp,
      });
    }
  }

  return {
    lessonProgress,
    codingAttempts,
    assessmentResults,
    projectMilestones,
    completedProjectIds,
    timestamp,
  };
}
