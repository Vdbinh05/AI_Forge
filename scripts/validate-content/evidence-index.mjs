import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

export const evidenceIndexPath = 'content/curriculum/EVIDENCE_INDEX.json';

export function buildEvidenceIndex(root) {
  const exerciseDir = path.join(root, 'content/exercises');
  const readJson = (file) => JSON.parse(fs.readFileSync(file, 'utf8'));
  const exercises = fs.readdirSync(exerciseDir).filter((file) => file.endsWith('.json'))
    .flatMap((file) => readJson(path.join(exerciseDir, file)).exercises)
    .map(({ id, lessonId, skillIds }) => [id, [lessonId, skillIds]])
    .sort(([a], [b]) => a.localeCompare(b, 'en'));
  const { projects } = readJson(path.join(root, 'content/projects/PROJECTS_STUDIO.json'));
  const assessmentDir = path.join(root, 'content/assessments');
  const assessments = fs.readdirSync(assessmentDir).filter((file) => file.endsWith('.json')).sort()
    .flatMap((file) => readJson(path.join(assessmentDir, file)).assessments)
    .filter((spec) => spec.kind === 'MASTERY_GATE')
    .map(({ id, phaseId, passThreshold, questions }) => [id, {
      phaseId,
      passThreshold,
      questions: questions.map((question) => ({
        id: question.id,
        domain: question.domain,
        type: question.type,
        points: question.points,
        correctIndex: question.correctIndex,
        correctIndices: question.correctIndices,
        numericAnswer: question.numericAnswer,
        numericTolerance: question.numericTolerance,
        rubricChecklistVi: question.rubricChecklistVi,
        promptMarkdownVi: question.type === 'RUBRIC_SELF_REVIEW' ? question.promptMarkdownVi : '',
        explanationVi: question.type === 'RUBRIC_SELF_REVIEW' ? question.explanationVi : '',
      })),
    }]);
  return {
    exercises: Object.fromEntries(exercises),
    assessments: Object.fromEntries(assessments),
    projectMilestones: Object.fromEntries(projects.map((project) => [
      project.id, project.milestones.map((milestone) => milestone.id),
    ])),
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const index = buildEvidenceIndex(process.cwd());
  const formatEntries = (entries) => Object.entries(entries)
    .map(([id, data]) => `    ${JSON.stringify(id)}: ${JSON.stringify(data)}`).join(',\n');
  fs.writeFileSync(evidenceIndexPath,
    `{\n  "exercises": {\n${formatEntries(index.exercises)}\n  },\n` +
    `  "assessments": {\n${formatEntries(index.assessments)}\n  },\n` +
    `  "projectMilestones": {\n${formatEntries(index.projectMilestones)}\n  }\n}\n`);
}
