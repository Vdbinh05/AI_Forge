import graph from '../../content/curriculum/CURRICULUM_GRAPH.json';
import evidenceIndex from '../../content/curriculum/EVIDENCE_INDEX.json';
import assessments from '../../content/assessments/ASSESSMENTS.json';
import middleAssessments from '../../content/assessments/phase-03-06.json';
import advancedAssessments from '../../content/assessments/phase-07-11-tracks.json';
import type {
  AssessmentResult,
  LessonProgress,
  ProjectMilestoneProgress,
} from '../../src/types/domain';

const lessonIds = new Set(graph.nodes.map((lesson) => lesson.id));
const projectIds = new Set(graph.projects.map((project) => project.id));
const nodes = new Map([...graph.nodes, ...graph.assessments, ...graph.projects]
  .map((node) => [node.id, node]));
const timestamp = '2026-12-02T00:00:00.000Z';
const specs = [...assessments.assessments, ...middleAssessments.assessments, ...advancedAssessments.assessments];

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
  const assessmentResults: AssessmentResult[] = [];
  const projectMilestones: ProjectMilestoneProgress[] = [];
  const completedProjectIds: string[] = [];

  for (const id of prerequisites) {
    if (lessonIds.has(id)) {
      lessonProgress.push({
        lessonId: id,
        masteryState: 'LEARNING',
        viewedAt: timestamp,
        completedReading: true,
        bookmarked: false,
        noteMarkdown: '',
        passedExerciseIds: [],
        independentSolveExerciseIds: [],
        lastScore: null,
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
          const answer = 'correctIndex' in question ? question.correctIndex
            : 'correctIndices' in question ? question.correctIndices
            : 'numericAnswer' in question ? question.numericAnswer
            : 'referenceSolution' in question ? question.referenceSolution
            : 'rubricChecklistVi' in question
              ? `${question.rubricChecklistVi?.join('. ')}. Tôi cần giải thích cơ chế và kết quả để tự kiểm tra.`
              : undefined;
          return [question.id, answer];
        })),
        completedAt: timestamp,
      });
    }
  }

  return { lessonProgress, assessmentResults, projectMilestones, completedProjectIds, timestamp };
}
