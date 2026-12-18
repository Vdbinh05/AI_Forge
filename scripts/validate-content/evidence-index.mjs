import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

export const evidenceIndexPath = 'content/curriculum/EVIDENCE_INDEX.json';

export function buildEvidenceIndex(root) {
  const exerciseDir = path.join(root, 'content/exercises');
  const readJson = (file) => JSON.parse(fs.readFileSync(file, 'utf8'));
  const rawExercises = fs
    .readdirSync(exerciseDir)
    .filter((file) => file.endsWith('.json'))
    .sort()
    .flatMap((file) => readJson(path.join(exerciseDir, file)).exercises);

  const exercises = rawExercises
    .map(({ id, lessonId, skillIds, titleVi, level, modality, variantOfExerciseId }) => [
      id,
      variantOfExerciseId
        ? [lessonId, skillIds, titleVi, level, modality, variantOfExerciseId]
        : [lessonId, skillIds, titleVi, level, modality],
    ])
    .sort(([a], [b]) => a.localeCompare(b, 'en'));

  const { projects } = readJson(path.join(root, 'content/projects/PROJECTS_STUDIO.json'));
  const assessmentDir = path.join(root, 'content/assessments');
  const assessments = fs
    .readdirSync(assessmentDir)
    .filter((file) => file.endsWith('.json'))
    .sort()
    .flatMap((file) => readJson(path.join(assessmentDir, file)).assessments)
    .filter((spec) => spec.kind === 'MASTERY_GATE')
    .map(({ id, phaseId, passThreshold, questions }) => [
      id,
      {
        phaseId,
        passThreshold,
        questions: questions.map((question) => {
          const compact = {
            id: question.id,
            domain: question.domain,
            type: question.type,
            points: question.points,
          };
          if (question.correctIndex !== undefined) compact.correctIndex = question.correctIndex;
          if (question.correctIndices !== undefined) compact.correctIndices = question.correctIndices;
          if (question.numericAnswer !== undefined) compact.numericAnswer = question.numericAnswer;
          if (question.numericTolerance !== undefined) compact.numericTolerance = question.numericTolerance;
          if (question.rubricChecklistVi !== undefined) compact.rubricChecklistVi = question.rubricChecklistVi;
          if (question.type === 'RUBRIC_SELF_REVIEW') {
            compact.promptMarkdownVi = question.promptMarkdownVi;
            compact.explanationVi = question.explanationVi;
          }
          return compact;
        }),
      },
    ]);

  return {
    exercises: Object.fromEntries(exercises),
    assessments: Object.fromEntries(assessments),
    projectMilestones: Object.fromEntries(
      projects.map((project) => [
        project.id,
        project.milestones.map((milestone) => milestone.id),
      ]),
    ),
    projectMilestoneSpecs: Object.fromEntries(
      projects.map((project) => [
        project.id,
        project.milestones.map((m) => [
          m.id,
          m.titleVi,
          m.deliverableVi,
          m.verificationCommand,
        ]),
      ]),
    ),
  };
}

export function writeEvidenceIndexFile(root = process.cwd()) {
  const index = buildEvidenceIndex(root);
  const formatEntries = (entries) =>
    Object.entries(entries)
      .map(([id, data]) => `    ${JSON.stringify(id)}: ${JSON.stringify(data)}`)
      .join(',\n');
  fs.writeFileSync(
    path.join(root, evidenceIndexPath),
    `{\n  "exercises": {\n${formatEntries(index.exercises)}\n  },\n` +
      `  "assessments": {\n${formatEntries(index.assessments)}\n  },\n` +
      `  "projectMilestones": {\n${formatEntries(index.projectMilestones)}\n  },\n` +
      `  "projectMilestoneSpecs": {\n${formatEntries(index.projectMilestoneSpecs)}\n  }\n}\n`,
  );
  return index;
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  writeEvidenceIndexFile(process.cwd());
}
