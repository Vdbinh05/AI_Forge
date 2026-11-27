import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const errors = [];

function readJson(relPath) {
  const full = path.join(ROOT, relPath);
  if (!fs.existsSync(full)) {
    errors.push(`Missing required file: ${relPath}`);
    return null;
  }
  try {
    return JSON.parse(fs.readFileSync(full, 'utf8'));
  } catch (err) {
    errors.push(`Invalid JSON in ${relPath}: ${err.message}`);
    return null;
  }
}

const VALID_RUNTIMES = new Set([
  'PYODIDE_BROWSER',
  'LOCAL_PYTHON_CPU',
  'LOCAL_RTX4060_GPU',
  'LOCAL_WSL2_DOCKER',
]);

const graph = readJson('content/curriculum/CURRICULUM_GRAPH.json');
if (graph) {
  const allNodes = [
    ...(graph.nodes ?? []),
    ...(graph.assessments ?? []),
    ...(graph.projects ?? []),
  ];
  const nodeIds = new Set(allNodes.map((n) => n.id));
  if (nodeIds.size !== allNodes.length) {
    errors.push('Duplicate entity IDs found in CURRICULUM_GRAPH.json');
  }

  for (const l of graph.nodes ?? []) {
    if (!VALID_RUNTIMES.has(l.executionRuntime)) {
      errors.push(`Invalid executionRuntime on lesson ${l.id}: ${l.executionRuntime}`);
    }
  }
  for (const p of graph.projects ?? []) {
    if (!VALID_RUNTIMES.has(p.executionRuntime)) {
      errors.push(`Invalid executionRuntime on project ${p.id}: ${p.executionRuntime}`);
    }
  }

  // Acyclic DAG topological verification
  const inDegree = new Map();
  const adj = new Map();
  for (const n of allNodes) {
    inDegree.set(n.id, 0);
    adj.set(n.id, []);
  }
  for (const n of allNodes) {
    for (const prereq of n.prerequisites ?? []) {
      if (!nodeIds.has(prereq)) {
        errors.push(`Missing prerequisite node ${prereq} referenced by ${n.id}`);
        continue;
      }
      adj.get(prereq).push(n.id);
      inDegree.set(n.id, (inDegree.get(n.id) ?? 0) + 1);
    }
  }
  const queue = [];
  for (const [id, deg] of inDegree.entries()) {
    if (deg === 0) queue.push(id);
  }
  let visited = 0;
  while (queue.length > 0) {
    const cur = queue.shift();
    visited += 1;
    for (const next of adj.get(cur) ?? []) {
      const nextDeg = inDegree.get(next) - 1;
      inDegree.set(next, nextDeg);
      if (nextDeg === 0) queue.push(next);
    }
  }
  if (visited !== allNodes.length) {
    errors.push(`Cycle detected in CURRICULUM_GRAPH.json prerequisites (${visited}/${allNodes.length} visited)`);
  }
}

const weekly = readJson('content/curriculum/WEEKLY_PLAN.json');
if (weekly) {
  for (const w of weekly.weeks ?? []) {
    const sum = (w.activities ?? []).reduce((a, b) => a + b.minutes, 0);
    if (sum > 420) {
      errors.push(`Week ${w.week} exceeds 420 minutes/week: ${sum}m`);
    }
    if ((w.reviewMinutes ?? 0) < 25) {
      errors.push(`Week ${w.week} reviewMinutes < 25: ${w.reviewMinutes}`);
    }
  }
}

const sources = readJson('content/resources/SOURCE_CATALOG.json');
if (sources) {
  if (!Array.isArray(sources.sources) || sources.sources.length < 30) {
    errors.push('SOURCE_CATALOG.json has fewer than 30 entries');
  }
}

const glossary = readJson('content/glossary/GLOSSARY.json');
if (glossary && (!Array.isArray(glossary.entries) || glossary.entries.length < 20)) {
  errors.push('GLOSSARY.json must have at least 20 bilingual entries');
}

const exercisesFile = readJson('content/exercises/phase-01-vertical.json');
if (exercisesFile) {
  for (const ex of exercisesFile.exercises ?? []) {
    if (!Array.isArray(ex.hints) || ex.hints.length !== 6) {
      errors.push(`Exercise ${ex.id} must have exactly 6 hint levels`);
    }
    if (!ex.referenceSolution) {
      errors.push(`Exercise ${ex.id} missing referenceSolution`);
    }
  }
}

const lessonFiles = [
  'content/lessons/phase-00/lesson-p00-01.json',
  'content/lessons/phase-01/lesson-p01-01.json',
  'content/lessons/phase-01/lesson-p01-02.json',
  'content/lessons/phase-01/lesson-p01-03.json',
];
for (const lf of lessonFiles) {
  const lesson = readJson(lf);
  if (lesson) {
    const requiredKeys = [
      'id',
      'titleVi',
      'learningObjectivesVi',
      'whyItMattersVi',
      'careerRelevanceVi',
      'quickRecallVi',
      'everydayAnalogyVi',
      'technicalDefinitionVi',
      'stepByStepExplanationMarkdownVi',
      'workedExampleMarkdownVi',
      'runnableCodeExample',
      'commonMisconceptionsVi',
      'commonErrorsVi',
      'debuggingInstructionsVi',
      'guidedPracticeExerciseId',
      'independentPracticeExerciseIds',
      'quizChecks',
      'masteryGateRuleVi',
      'vocabularyKeys',
      'sourceIds',
      'recommendedReviewActivityVi',
    ];
    for (const k of requiredKeys) {
      if (!lesson[k]) {
        errors.push(`Lesson ${lf} missing required field: ${k}`);
      }
    }
  }
}

const assessmentsFile = readJson('content/assessments/ASSESSMENTS.json');
if (assessmentsFile) {
  const ids = new Set((assessmentsFile.assessments ?? []).map((a) => a.id));
  if (!ids.has('assess-diag-00') || !ids.has('assess-p01-mastery')) {
    errors.push('ASSESSMENTS.json missing assess-diag-00 or assess-p01-mastery');
  }
}

if (errors.length > 0) {
  console.error('Content validation FAILED:');
  for (const e of errors) console.error(' -', e);
  process.exit(1);
}

console.log(
  `Content validation PASSED: ${graph?.nodes?.length ?? 0} graph lessons, ${weekly?.weeks?.length ?? 0} weeks, ${sources?.sources?.length ?? 0} verified sources, ${exercisesFile?.exercises?.length ?? 0} vertical-slice exercises.`,
);
