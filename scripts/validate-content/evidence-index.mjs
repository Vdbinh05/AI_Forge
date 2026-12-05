import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

export const evidenceIndexPath = 'content/curriculum/EVIDENCE_INDEX.json';

function readAllLessonFiles(lessonsRoot) {
  const lessons = [];
  for (const sub of fs.readdirSync(lessonsRoot, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
    if (!sub.isDirectory()) continue;
    const subDir = path.join(lessonsRoot, sub.name);
    for (const file of fs.readdirSync(subDir).filter((f) => f.endsWith('.json')).sort()) {
      lessons.push(JSON.parse(fs.readFileSync(path.join(subDir, file), 'utf8')));
    }
  }
  return lessons.sort((a, b) => a.id.localeCompare(b.id, 'en'));
}

export function buildEvidenceIndex(root) {
  const exerciseDir = path.join(root, 'content/exercises');
  const readJson = (file) => JSON.parse(fs.readFileSync(file, 'utf8'));
  const rawExercises = fs
    .readdirSync(exerciseDir)
    .filter((file) => file.endsWith('.json'))
    .flatMap((file) => readJson(path.join(exerciseDir, file)).exercises);

  const exercises = rawExercises
    .map(({ id, lessonId, skillIds, titleVi, level, modality, variantOfExerciseId }) => [
      id,
      [lessonId, skillIds, titleVi, level, modality, variantOfExerciseId ?? null],
    ])
    .sort(([a], [b]) => a.localeCompare(b, 'en'));

  const exById = new Map(rawExercises.map((ex) => [ex.id, ex]));
  const variantsByLesson = new Map();
  for (const ex of rawExercises) {
    if (ex.variantOfExerciseId) {
      const mapForLesson = variantsByLesson.get(ex.lessonId) ?? {};
      const list = mapForLesson[ex.variantOfExerciseId] ?? [];
      list.push(ex.id);
      mapForLesson[ex.variantOfExerciseId] = list.sort((a, b) => a.localeCompare(b, 'en'));
      variantsByLesson.set(ex.lessonId, mapForLesson);
    }
  }

  const authoredLessons = readAllLessonFiles(path.join(root, 'content/lessons'));
  const lessonExercises = authoredLessons.map((lesson) => {
    const core = [
      lesson.guidedPracticeExerciseId,
      ...(lesson.independentPracticeExerciseIds ?? []),
    ].filter((id) => Boolean(id) && !exById.get(id)?.variantOfExerciseId);
    const variants = variantsByLesson.get(lesson.id) ?? {};
    return [lesson.id, { core, variants }];
  });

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
      },
    ]);

  return {
    exercises: Object.fromEntries(exercises),
    lessonExercises: Object.fromEntries(lessonExercises),
    assessments: Object.fromEntries(assessments),
    projectMilestones: Object.fromEntries(
      projects.map((project) => [
        project.id,
        project.milestones.map((milestone) => milestone.id),
      ]),
    ),
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const index = buildEvidenceIndex(process.cwd());
  const formatEntries = (entries) =>
    Object.entries(entries)
      .map(([id, data]) => `    ${JSON.stringify(id)}: ${JSON.stringify(data)}`)
      .join(',\n');
  fs.writeFileSync(
    evidenceIndexPath,
    `{\n  "exercises": {\n${formatEntries(index.exercises)}\n  },\n` +
      `  "lessonExercises": {\n${formatEntries(index.lessonExercises)}\n  },\n` +
      `  "assessments": {\n${formatEntries(index.assessments)}\n  },\n` +
      `  "projectMilestones": {\n${formatEntries(index.projectMilestones)}\n  }\n}\n`,
  );
}
