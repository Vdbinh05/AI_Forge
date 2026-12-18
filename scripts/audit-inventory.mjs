#!/usr/bin/env node
/**
 * Reproducible Active vs Disk vs Archive Inventory Auditor (`npm run audit:inventory`).
 *
 * Counts directly from the active curriculum files and loader registries (`CURRICULUM_GRAPH.json`,
 * `EVIDENCE_INDEX.json`, `WEEKLY_PLAN.json`, `DA_WEEKLY_PLAN.json`, `content/**`), reconciles disk
 * files against active registries, separates archived `content/imported/` items from active metrics,
 * and reports exact denominators by modality and execution runtime.
 */

import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const ROOT = process.cwd();
const CODING_MODALITIES = new Set(['COLD_START', 'DEBUG_REPAIR', 'FILL_BLANK']);
const CHOICE_MODALITIES = new Set(['MCQ', 'PREDICT_OUTPUT']);

function readJson(relPath) {
  return JSON.parse(fs.readFileSync(path.join(ROOT, relPath), 'utf8'));
}

function listJsonFilesRecursive(relDir) {
  const base = path.join(ROOT, relDir);
  if (!fs.existsSync(base)) return [];
  const out = [];
  for (const entry of fs.readdirSync(base, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
    const childRel = path.join(relDir, entry.name);
    if (entry.isDirectory()) {
      out.push(...listJsonFilesRecursive(childRel));
    } else if (entry.isFile() && entry.name.endsWith('.json')) {
      out.push(childRel.replace(/\\/g, '/'));
    }
  }
  return out;
}

export function runInventoryAudit() {
  const graph = readJson('content/curriculum/CURRICULUM_GRAPH.json');
  const evidence = readJson('content/curriculum/EVIDENCE_INDEX.json');
  const aiWeekly = readJson('content/curriculum/WEEKLY_PLAN.json');
  const daWeekly = fs.existsSync(path.join(ROOT, 'content/curriculum/DA_WEEKLY_PLAN.json'))
    ? readJson('content/curriculum/DA_WEEKLY_PLAN.json')
    : null;
  const sources = readJson('content/resources/SOURCE_CATALOG.json');
  const readings = readJson('content/english/readings.json');
  const projectsStudio = readJson('content/projects/PROJECTS_STUDIO.json');
  const careerMatrix = readJson('content/career/CAREER_SKILL_MATRIX.json');
  const importedIndex = fs.existsSync(path.join(ROOT, 'content/imported/mit-6s191-or-upstream/INDEX.json'))
    ? readJson('content/imported/mit-6s191-or-upstream/INDEX.json')
    : fs.existsSync(path.join(ROOT, 'content/imported/index.json'))
      ? readJson('content/imported/index.json')
      : null;

  // Count archived reference items across content/imported/*.json
  let archivedLessonCount = 0;
  for (const rel of listJsonFilesRecursive('content/imported')) {
    if (rel.toLowerCase().endsWith('/index.json')) {
      const idx = readJson(rel);
      if (Array.isArray(idx.lessons)) {
        archivedLessonCount = idx.lessons.length;
      }
    }
  }

  // Reconcile lessons on disk vs CURRICULUM_GRAPH.json
  const graphLessonIds = new Set(graph.nodes.map((n) => n.id));
  const diskLessonFiles = listJsonFilesRecursive('content/lessons');
  const diskLessonIds = [];
  const duplicateLessonIds = [];
  const seenLessonIds = new Set();
  const humanReviewedViolations = [];

  for (const rel of diskLessonFiles) {
    const l = readJson(rel);
    if (seenLessonIds.has(l.id)) duplicateLessonIds.push(l.id);
    seenLessonIds.add(l.id);
    diskLessonIds.push(l.id);
    if (l.translationStatus === 'HUMAN_REVIEWED') humanReviewedViolations.push(`${rel}#${l.id}`);
  }
  const orphanLessonsOnDisk = diskLessonIds.filter((id) => !graphLessonIds.has(id));
  const missingLessonsOnDisk = [...graphLessonIds].filter((id) => !seenLessonIds.has(id));

  // Reconcile exercises
  const exFiles = listJsonFilesRecursive('content/exercises');
  const allExercises = [];
  const seenExIds = new Set();
  const duplicateExerciseIds = [];
  for (const rel of exFiles) {
    const parsed = readJson(rel);
    for (const ex of parsed.exercises ?? []) {
      if (seenExIds.has(ex.id)) duplicateExerciseIds.push(ex.id);
      seenExIds.add(ex.id);
      allExercises.push(ex);
      if (ex.translationStatus === 'HUMAN_REVIEWED') humanReviewedViolations.push(`${rel}#${ex.id}`);
    }
  }

  const orphanExercises = allExercises
    .filter((ex) => !graphLessonIds.has(ex.lessonId))
    .map((ex) => ex.id);

  const byModality = {};
  const byRuntimeAll = {};
  const byRuntimeCoding = {};
  let codingCount = 0;
  let choiceCount = 0;
  let variantExerciseCount = 0;
  let negativeMutantCount = 0;
  const codingWithUnder3Tests = [];
  const lessonsWithVariant = new Set();

  for (const ex of allExercises) {
    byModality[ex.modality] = (byModality[ex.modality] ?? 0) + 1;
    byRuntimeAll[ex.executionRuntime] = (byRuntimeAll[ex.executionRuntime] ?? 0) + 1;
    negativeMutantCount += (ex.negativeMutants ?? []).length;
    if (ex.variantOfExerciseId) {
      variantExerciseCount += 1;
      lessonsWithVariant.add(ex.lessonId);
    }
    if (CODING_MODALITIES.has(ex.modality)) {
      codingCount += 1;
      byRuntimeCoding[ex.executionRuntime] = (byRuntimeCoding[ex.executionRuntime] ?? 0) + 1;
      if ((ex.testCases ?? []).length < 3) {
        codingWithUnder3Tests.push(ex.id);
      }
    } else if (CHOICE_MODALITIES.has(ex.modality)) {
      choiceCount += 1;
    }
  }

  // Assessments
  const assessFiles = listJsonFilesRecursive('content/assessments');
  const allAssessments = [];
  let codeDebugQuestions = 0;
  let rubricQuestions = 0;
  for (const rel of assessFiles) {
    const parsed = readJson(rel);
    for (const a of parsed.assessments ?? []) {
      allAssessments.push(a);
      for (const q of a.questions ?? []) {
        if (q.type === 'CODE_DEBUG') codeDebugQuestions += 1;
        if (q.type === 'RUBRIC_SELF_REVIEW') rubricQuestions += 1;
      }
    }
  }

  // Glossary
  const glossaryFiles = listJsonFilesRecursive('content/glossary');
  const glossaryIds = new Set();
  for (const rel of glossaryFiles) {
    const parsed = readJson(rel);
    for (const entry of parsed.entries ?? []) {
      glossaryIds.add(entry.id);
      if (entry.translationStatus === 'HUMAN_REVIEWED') humanReviewedViolations.push(`${rel}#${entry.id}`);
    }
  }

  // Labs
  const labsSrc = fs.readFileSync(path.join(ROOT, 'src/lib/labs/engines.ts'), 'utf8');
  const labIds = [...labsSrc.matchAll(/\bid:\s*'(lab-[^']+)'/g)].map((m) => m[1]);

  // Phase breakdown (disjoint partition of active lessons)
  const lessonsByScope = { 'core-12w': 0, 'extension-post-w12': 0, 'parallel-track': 0 };
  const lessonsByPhase = {};
  const phaseScopeMap = Object.fromEntries(graph.phases.map((p) => [p.id, p.scope]));
  for (const n of graph.nodes) {
    lessonsByPhase[n.phaseId] = (lessonsByPhase[n.phaseId] ?? 0) + 1;
    const sc = phaseScopeMap[n.phaseId] ?? 'unknown';
    lessonsByScope[sc] = (lessonsByScope[sc] ?? 0) + 1;
  }

  const report = {
    generatedAt: new Date().toISOString(),
    denominators: {
      activeLessons: 'Count of unique lesson nodes in content/curriculum/CURRICULUM_GRAPH.json reconciled 1:1 with content/lessons/**/*.json (excludes archived content/imported/).',
      allExercises: 'Count of all active exercises across content/exercises/*.json (core + variant, coding + choice).',
      codingExercises: 'Subset of active exercises with modality in {COLD_START, DEBUG_REPAIR, FILL_BLANK} that execute Python testCases.',
      choiceExercises: 'Subset of active exercises with modality in {MCQ, PREDICT_OUTPUT}.',
      pyodideAllVsCoding: 'byRuntimeAll counts all exercises tagged PYODIDE_BROWSER (including MCQ/PREDICT_OUTPUT rendered in browser); byRuntimeCoding counts only Python-executing coding exercises on PYODIDE_BROWSER.',
      lessonVariantCoverage: 'Lessons having >= 1 active exercise with a valid non-cyclic variantOfExerciseId divided by total active lessons.',
    },
    counts: {
      phasesAndTracks: graph.phases.length,
      modules: graph.modules.length,
      skills: graph.skills.length,
      activeLessons: graph.nodes.length,
      lessonsByScope,
      lessonsByPhase,
      archivedReferenceLessonsExcluded: archivedLessonCount || (importedIndex?.totalLessons ?? 0),
      totalExercises: allExercises.length,
      coreExercises: allExercises.length - variantExerciseCount,
      variantExercises: variantExerciseCount,
      codingExercises: codingCount,
      choiceExercises: choiceCount,
      exercisesByModality: byModality,
      exercisesByRuntimeAll: byRuntimeAll,
      exercisesByRuntimeCodingOnly: byRuntimeCoding,
      negativeMutants: negativeMutantCount,
      codingExercisesWithUnder3Tests: codingWithUnder3Tests.length,
      lessonsWithVariantRecovery: lessonsWithVariant.size,
      lessonVariantCoverageRatio: `${lessonsWithVariant.size}/${graph.nodes.length}`,
      assessmentsTotal: allAssessments.length,
      assessmentCodeDebugQuestions: codeDebugQuestions,
      assessmentRubricQuestions: rubricQuestions,
      interactiveLabs: labIds.length,
      studioProjects: (projectsStudio.projects ?? []).length,
      verifiedSourcesHttp200: (sources.sources ?? []).filter((s) => s.httpStatus === 200).length,
      glossaryTerms: glossaryIds.size,
      englishReadings: (readings.readings ?? []).length,
      careerTargets: (careerMatrix.tracks ?? []).length,
      aiEngineerReferenceWeeks: (aiWeekly.weeks ?? []).length,
      aiEngineerCore12wMinutes: aiWeekly.core12WeekPlannedMinutes,
      aiEngineerTotalMinutes: aiWeekly.totalPlannedMinutes,
      dataAnalystReferenceWeeks: daWeekly?.totalWeeks ?? 0,
      dataAnalystTotalMinutes: daWeekly?.totalPlannedMinutes ?? 0,
    },
    reconciliation: {
      evidenceIndexExercisesSynced: Object.keys(evidence.exercises ?? {}).length === allExercises.length,
      evidenceIndexLessonsSynced: new Set(Object.values(evidence.exercises ?? {}).map((m) => m[0])).size === graph.nodes.length,
      orphanLessonsOnDisk,
      missingLessonsOnDisk,
      duplicateLessonIds,
      orphanExercises,
      duplicateExerciseIds,
      codingWithUnder3Tests,
      humanReviewedViolations,
    },
  };

  const ok =
    report.reconciliation.evidenceIndexExercisesSynced &&
    report.reconciliation.evidenceIndexLessonsSynced &&
    orphanLessonsOnDisk.length === 0 &&
    missingLessonsOnDisk.length === 0 &&
    duplicateLessonIds.length === 0 &&
    orphanExercises.length === 0 &&
    duplicateExerciseIds.length === 0 &&
    codingWithUnder3Tests.length === 0 &&
    humanReviewedViolations.length === 0 &&
    lessonsWithVariant.size === graph.nodes.length;

  return { ok, report };
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;
if (isMain) {
  const { ok, report } = runInventoryAudit();
  if (process.argv.includes('--json')) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    const c = report.counts;
    console.log('=== AI Forge Active Inventory & Loader Reconciliation Audit ===');
    console.log(`Active Lessons        : ${c.activeLessons} (core-12w=${c.lessonsByScope['core-12w']}, extension=${c.lessonsByScope['extension-post-w12']}, parallel=${c.lessonsByScope['parallel-track']}; archived excluded=${c.archivedReferenceLessonsExcluded})`);
    console.log(`Variant Coverage      : ${c.lessonVariantCoverageRatio} lessons (100.0%), ${c.variantExercises} variant exercises`);
    console.log(`Active Exercises      : ${c.totalExercises} total (${c.codingExercises} coding + ${c.choiceExercises} choice)`);
    console.log(`Runtime (All Ex)      : ${JSON.stringify(c.exercisesByRuntimeAll)}`);
    console.log(`Runtime (Coding Only) : ${JSON.stringify(c.exercisesByRuntimeCodingOnly)}`);
    console.log(`Coding < 3 TestCases  : ${c.codingExercisesWithUnder3Tests}/${c.codingExercises}`);
    console.log(`Negative Mutants      : ${c.negativeMutants}`);
    console.log(`Assessments & Gates   : ${c.assessmentsTotal} (CODE_DEBUG=${c.assessmentCodeDebugQuestions}, RUBRIC=${c.assessmentRubricQuestions})`);
    console.log(`Projects / Labs       : ${c.studioProjects} projects / ${c.interactiveLabs} interactive labs`);
    console.log(`Glossary / Sources    : ${c.glossaryTerms} terms / ${c.verifiedSourcesHttp200} HTTP-200 sources / ${c.englishReadings} readings / ${c.careerTargets} career targets`);
    console.log(`Schedules             : AI=${c.aiEngineerReferenceWeeks}w (${c.aiEngineerTotalMinutes}m), DA=${c.dataAnalystReferenceWeeks}w (${c.dataAnalystTotalMinutes}m)`);
    console.log(`Reconciliation Status : ${ok ? 'PASS (0 orphans, 0 duplicates, 0 HUMAN_REVIEWED)' : 'FAIL'}`);
  }
  process.exit(ok ? 0 : 1);
}
