#!/usr/bin/env node
/**
 * Repeatable checkpoint/resume audit workflow script across all 71 APPROVED_WITH_MINOR_FIXES
 * lessons in docs/v3/LESSON_AUDIT_MATRIX.json.
 *
 * Usage:
 *   node scripts/validate-content/audit-71-minor-fixes.mjs [--batch <n>] [--checkpoint <path>] [--resume] [--concurrency <n>] [--out <path>]
 */

import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';

const ROOT = process.cwd();
const OUT_DEFAULT = path.join(ROOT, 'AUDIT_71_WORKFLOW_OUTPUT.json');

function parseArgs(argv) {
  const opts = {
    batch: null,
    checkpoint: null,
    resume: false,
    concurrency: 4,
    out: null,
  };
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (a === '--batch' && argv[i + 1]) {
      opts.batch = argv[++i];
    } else if (a === '--checkpoint' && argv[i + 1]) {
      opts.checkpoint = argv[++i];
    } else if (a === '--resume') {
      opts.resume = true;
    } else if (a === '--concurrency' && argv[i + 1]) {
      const n = Number(argv[++i]);
      if (Number.isFinite(n) && n >= 1) opts.concurrency = Math.min(8, Math.floor(n));
    } else if (a === '--out' && argv[i + 1]) {
      opts.out = argv[++i];
    }
  }
  return opts;
}

function normalizeBatchId(raw) {
  if (!raw) return null;
  const trimmed = String(raw).trim();
  if (/^batch-\d+$/i.test(trimmed)) return trimmed.toLowerCase();
  const num = Number(trimmed);
  if (Number.isInteger(num) && num >= 1) {
    return `batch-${String(num).padStart(2, '0')}`;
  }
  return trimmed;
}

function hasBalancedDelimitersInCodeBlock(text) {
  if (typeof text !== 'string') return true;
  const blocks = [...text.matchAll(/```python\r?\n([\s\S]*?)```/g)].map((m) => m[1]);
  if (blocks.length === 0) return true;
  let openParen = 0;
  let closeParen = 0;
  let openBracket = 0;
  let closeBracket = 0;
  for (const rawLine of blocks.join('\n').split(/\r?\n/)) {
    const trimmed = rawLine.trim();
    if (trimmed.startsWith('#')) continue;
    const withoutComment = rawLine.replace(/#.*$/, '');
    for (const ch of withoutComment) {
      if (ch === '(') openParen += 1;
      else if (ch === ')') closeParen += 1;
      else if (ch === '[') openBracket += 1;
      else if (ch === ']') closeBracket += 1;
    }
  }
  return openParen === closeParen && openBracket === closeBracket;
}

async function runPool(items, concurrency, worker) {
  const results = new Array(items.length);
  let cursor = 0;
  async function next() {
    while (true) {
      const idx = cursor;
      cursor += 1;
      if (idx >= items.length) return;
      results[idx] = await worker(items[idx], idx);
    }
  }
  const workers = Array.from({ length: Math.min(concurrency, Math.max(1, items.length)) }, () => next());
  await Promise.all(workers);
  return results;
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  const targetBatchId = normalizeBatchId(opts.batch);
  const checkpointPath = opts.checkpoint
    ? path.resolve(ROOT, opts.checkpoint)
    : null;
  const outPath = opts.out ? path.resolve(ROOT, opts.out) : null;

  const matrixPath = path.join(ROOT, 'docs', 'v3', 'LESSON_AUDIT_MATRIX.json');
  const matrix = JSON.parse(await fsp.readFile(matrixPath, 'utf8'));

  const weeklyPath = path.join(ROOT, 'content', 'curriculum', 'WEEKLY_PLAN.json');
  const weeklyPlan = JSON.parse(await fsp.readFile(weeklyPath, 'utf8'));
  const weekByLesson = new Map();
  for (const w of weeklyPlan.weeks ?? []) {
    for (const act of w.activities ?? []) {
      if (act.kind === 'lesson') {
        weekByLesson.set(act.refId, {
          week: w.week,
          weekTotalMinutes: w.totalMinutes,
          maxAllowedMinutes: w.maxAllowedMinutes,
          scheduledMinutes: act.minutes,
        });
      }
    }
  }

  // Load all exercises from content/exercises/*.json
  const exDir = path.join(ROOT, 'content', 'exercises');
  const exFiles = (await fsp.readdir(exDir)).filter((f) => f.endsWith('.json')).sort();
  const exerciseById = new Map();
  const exercisesByLesson = new Map();
  for (const ef of exFiles) {
    const raw = JSON.parse(await fsp.readFile(path.join(exDir, ef), 'utf8'));
    for (const ex of raw.exercises ?? []) {
      exerciseById.set(ex.id, { ...ex, _file: `content/exercises/${ef}` });
      if (!exercisesByLesson.has(ex.lessonId)) exercisesByLesson.set(ex.lessonId, []);
      exercisesByLesson.get(ex.lessonId).push({ ...ex, _file: `content/exercises/${ef}` });
    }
  }

  // Load all batch review files from docs/v3/reviews/batches/batch-*.json
  const batchesDir = path.join(ROOT, 'docs', 'v3', 'reviews', 'batches');
  const batchFiles = (await fsp.readdir(batchesDir)).filter((f) => /^batch-\d+\.json$/.test(f)).sort();
  const batchRecordByLesson = new Map();
  for (const bf of batchFiles) {
    const raw = JSON.parse(await fsp.readFile(path.join(batchesDir, bf), 'utf8'));
    for (const entry of raw.lessons ?? []) {
      batchRecordByLesson.set(entry.lessonId, { ...entry, _batchFile: `docs/v3/reviews/batches/${bf}` });
    }
  }

  const allMinorLessons = (matrix.lessons ?? []).filter((l) => l.verdict === 'APPROVED_WITH_MINOR_FIXES');
  const targetLessons = targetBatchId
    ? allMinorLessons.filter((l) => String(l.batchId).toLowerCase() === targetBatchId)
    : allMinorLessons;

  let completedMap = new Map();
  if (opts.resume && checkpointPath && fs.existsSync(checkpointPath)) {
    const prev = JSON.parse(await fsp.readFile(checkpointPath, 'utf8'));
    for (const item of prev.records ?? []) {
      completedMap.set(item.lessonId, item);
    }
    console.log(`[resume] Loaded ${completedMap.size} completed records from ${checkpointPath}`);
  }

  let writeQueue = Promise.resolve();
  async function persistCheckpoint() {
    if (!checkpointPath) return;
    writeQueue = writeQueue.then(async () => {
      await fsp.mkdir(path.dirname(checkpointPath), { recursive: true });
      const ordered = targetLessons
        .map((l) => completedMap.get(l.lessonId))
        .filter(Boolean);
      await fsp.writeFile(
        checkpointPath,
        JSON.stringify(
          {
            schemaVersion: 1,
            updatedAt: new Date().toISOString(),
            totalTarget: targetLessons.length,
            completedCount: ordered.length,
            records: ordered,
          },
          null,
          2,
        ),
        'utf8',
      );
    });
    await writeQueue;
  }

  const pendingLessons = targetLessons.filter((l) => !completedMap.has(l.lessonId));

  await runPool(pendingLessons, opts.concurrency, async (mEntry) => {
    const lessonId = mEntry.lessonId;
    const lessonFileRel = mEntry.filePath;
    const lessonFileAbs = path.join(ROOT, lessonFileRel);
    const diskExists = fs.existsSync(lessonFileAbs);
    const lessonJson = diskExists ? JSON.parse(await fsp.readFile(lessonFileAbs, 'utf8')) : null;
    const batchEntry = batchRecordByLesson.get(lessonId) ?? null;
    const weekInfo = weekByLesson.get(lessonId) ?? null;

    const coreIds = lessonJson
      ? [
          ...(lessonJson.guidedPracticeExerciseId ? [lessonJson.guidedPracticeExerciseId] : []),
          ...(lessonJson.independentPracticeExerciseIds ?? []),
        ]
      : [];
    const coreExercises = coreIds.map((id) => exerciseById.get(id)).filter(Boolean);
    const allLessonExercises = exercisesByLesson.get(lessonId) ?? [];
    const variantExercises = allLessonExercises.filter((ex) => Boolean(ex.variantOfExerciseId));

    const codingModalities = new Set(['FILL_BLANK', 'DEBUG_REPAIR', 'COLD_START']);
    const codingExercises = coreExercises
      .filter((ex) => codingModalities.has(ex.modality))
      .map((ex) => {
        const tcs = ex.testCases ?? [];
        const visibleCount = tcs.filter((t) => t.visibility === 'VISIBLE').length;
        const hiddenCount = tcs.filter((t) => t.visibility === 'HIDDEN').length;
        const l5Hint = (ex.hints ?? []).find((h) => h.level === 5)?.contentVi ?? '';
        return {
          id: ex.id,
          file: ex._file,
          level: ex.level,
          modality: ex.modality,
          executionRuntime: ex.executionRuntime,
          testCaseCount: tcs.length,
          visibleTestCount: visibleCount,
          hiddenTestCount: hiddenCount,
          negativeMutantCount: (ex.negativeMutants ?? []).length,
          hintCount: (ex.hints ?? []).length,
          l5BalancedDelimiters: hasBalancedDelimitersInCodeBlock(l5Hint),
        };
      });

    const variantCodingExercises = variantExercises
      .filter((ex) => codingModalities.has(ex.modality))
      .map((ex) => ({
        id: ex.id,
        file: ex._file,
        level: ex.level,
        modality: ex.modality,
        executionRuntime: ex.executionRuntime,
        testCaseCount: (ex.testCases ?? []).length,
        negativeMutantCount: (ex.negativeMutants ?? []).length,
      }));

    const hasColdStart = coreExercises.some((ex) => ex.modality === 'COLD_START');
    const twoTestCaseCoding = codingExercises.filter((c) => c.testCaseCount <= 2).map((c) => c.id);
    const missingMutants = codingExercises.filter((c) => c.negativeMutantCount === 0).map((c) => c.id);

    const diskRuntime = lessonJson?.executionRuntime ?? null;
    const coreRuntimes = coreExercises.map((ex) => ({ id: ex.id, executionRuntime: ex.executionRuntime }));
    const hasLocalLessonWithPyodideEx =
      Boolean(diskRuntime && diskRuntime.startsWith('LOCAL_')) &&
      coreExercises.some((ex) => ex.executionRuntime === 'PYODIDE_BROWSER');

    const issuesFound = mEntry.issuesFound ?? [];
    const requiredRevisions = mEntry.requiredRevisions ?? [];
    const technicalClaimsChecked = mEntry.technicalClaimsChecked ?? [];
    const scientificIssues = mEntry.scientificIssues ?? [];
    const pedagogicalIssues = mEntry.pedagogicalIssues ?? [];
    const assessmentIssues = mEntry.assessmentIssues ?? [];
    const revisionRequests = mEntry.revisionRequests ?? [];

    const categories = [];
    if (!hasColdStart || [...pedagogicalIssues, ...revisionRequests].some((s) => /COLD_START/i.test(s))) {
      categories.push('MISSING_L5_COLD_START');
    }
    if (assessmentIssues.length > 0 || twoTestCaseCoding.length > 0) {
      categories.push('TWO_TEST_CASE_CODING');
    }
    if (hasLocalLessonWithPyodideEx || pedagogicalIssues.some((s) => /PYODIDE_BROWSER|runtime/i.test(s))) {
      categories.push('RUNTIME_DISCLOSURE');
    }
    if (lessonId === 'lesson-p01-03' || pedagogicalIssues.some((s) => /chú thích kiểu|type/i.test(s))) {
      categories.push('EARLY_TYPE_ANNOTATION_TRANSITION');
    }
    const nominalEst = lessonJson?.estMinutes ?? mEntry.estimatedMinutes;
    const realisticEst = mEntry.realisticMinutesEstimate ?? nominalEst;
    if (realisticEst !== nominalEst) {
      categories.push('EST_MINUTES_DELTA');
    }

    const diskDiscrepancies = [];
    if (!diskExists) diskDiscrepancies.push(`Missing lesson file on disk: ${lessonFileRel}`);
    if (lessonJson && lessonJson.estMinutes !== mEntry.estimatedMinutes) {
      diskDiscrepancies.push(
        `estMinutes mismatch: disk=${lessonJson.estMinutes} vs matrix=${mEntry.estimatedMinutes}`,
      );
    }
    if (weekInfo && lessonJson && weekInfo.scheduledMinutes !== lessonJson.estMinutes) {
      diskDiscrepancies.push(
        `WEEKLY_PLAN mismatch: scheduled=${weekInfo.scheduledMinutes} vs disk=${lessonJson.estMinutes}`,
      );
    }
    if (batchEntry && batchEntry.verdict !== mEntry.verdict) {
      diskDiscrepancies.push(
        `Batch verdict mismatch: batch=${batchEntry.verdict} vs matrix=${mEntry.verdict}`,
      );
    }
    for (const ce of codingExercises) {
      if (!ce.l5BalancedDelimiters) {
        diskDiscrepancies.push(`Exercise ${ce.id} L5 hint has unbalanced delimiters`);
      }
    }
    if (lessonId === 'lesson-p01-03') {
      const ex03 = exerciseById.get('ex-p01-03-coldstart-grade');
      const promptHasTypeNote =
        typeof ex03?.promptMarkdownVi === 'string' &&
        (ex03.promptMarkdownVi.includes('p01-09') || ex03.promptMarkdownVi.includes('type hint') || ex03.promptMarkdownVi.includes('chú thích kiểu'));
      if (!promptHasTypeNote) {
        diskDiscrepancies.push('ex-p01-03-coldstart-grade prompt lacks optional type annotation transition note');
      }
    }

    const record = {
      lessonId,
      orderIndex: mEntry.orderIndex,
      phaseId: mEntry.phaseId,
      moduleId: mEntry.moduleId,
      batchId: mEntry.batchId,
      batchFile: batchEntry?._batchFile ?? null,
      filePath: lessonFileRel,
      diskExists,
      verdict: mEntry.verdict,
      maxSeverity: mEntry.maxSeverity,
      rubricScoreTotal: mEntry.rubricScore100?.total ?? null,
      executionRuntime: diskRuntime,
      coreExerciseRuntimes: coreRuntimes,
      hasLocalLessonWithPyodideEx,
      estMinutes: nominalEst,
      realisticMinutesEstimate: realisticEst,
      minutesDelta: realisticEst - nominalEst,
      weeklyPlan: weekInfo,
      actualCoreExerciseCount: coreExercises.length,
      coreExerciseIds: coreIds,
      variantExerciseIds: variantExercises.map((v) => v.id),
      hasColdStart,
      codingExercises,
      variantCodingExercises,
      twoTestCaseCodingExercises: twoTestCaseCoding,
      missingMutantCodingExercises: missingMutants,
      matrixAuditFields: {
        issuesFound,
        requiredRevisions,
        technicalClaimsChecked,
        scientificIssues,
        pedagogicalIssues,
        assessmentIssues,
        revisionRequests,
      },
      categories,
      diskDiscrepancies,
    };

    completedMap.set(lessonId, record);
    await persistCheckpoint();
  });

  const orderedRecords = targetLessons.map((l) => completedMap.get(l.lessonId)).filter(Boolean);

  const summary = {
    schemaVersion: 1,
    generatedAt: new Date().toISOString(),
    filterBatchId: targetBatchId,
    totalMatrixMinorFixes: allMinorLessons.length,
    auditedCount: orderedRecords.length,
    categoryCounts: {
      MISSING_L5_COLD_START: orderedRecords.filter((r) => r.categories.includes('MISSING_L5_COLD_START')).length,
      TWO_TEST_CASE_CODING: orderedRecords.filter((r) => r.categories.includes('TWO_TEST_CASE_CODING')).length,
      RUNTIME_DISCLOSURE: orderedRecords.filter((r) => r.categories.includes('RUNTIME_DISCLOSURE')).length,
      EARLY_TYPE_ANNOTATION_TRANSITION: orderedRecords.filter((r) => r.categories.includes('EARLY_TYPE_ANNOTATION_TRANSITION')).length,
      EST_MINUTES_DELTA: orderedRecords.filter((r) => r.categories.includes('EST_MINUTES_DELTA')).length,
    },
    lessonsMissingColdStart: orderedRecords.filter((r) => !r.hasColdStart).map((r) => r.lessonId),
    lessonsWithTwoTestCaseCoding: orderedRecords
      .filter((r) => r.twoTestCaseCodingExercises.length > 0)
      .map((r) => ({ lessonId: r.lessonId, exercises: r.twoTestCaseCodingExercises })),
    lessonsWithDiscrepancies: orderedRecords
      .filter((r) => r.diskDiscrepancies.length > 0)
      .map((r) => ({ lessonId: r.lessonId, discrepancies: r.diskDiscrepancies })),
    weeklyCeilingCheck: {
      allWithin420: orderedRecords.every((r) => !r.weeklyPlan || r.weeklyPlan.weekTotalMinutes <= 420),
    },
    records: orderedRecords,
  };

  if (outPath) {
    await fsp.mkdir(path.dirname(outPath), { recursive: true });
    await fsp.writeFile(outPath, JSON.stringify(summary, null, 2), 'utf8');
  } else if (!checkpointPath) {
    await fsp.writeFile(OUT_DEFAULT, JSON.stringify(summary, null, 2), 'utf8');
  }

  console.log(
    JSON.stringify(
      {
        auditedCount: summary.auditedCount,
        totalMatrixMinorFixes: summary.totalMatrixMinorFixes,
        categoryCounts: summary.categoryCounts,
        lessonsMissingColdStart: summary.lessonsMissingColdStart,
        twoTestCaseCount: summary.lessonsWithTwoTestCaseCoding.length,
        discrepancyCount: summary.lessonsWithDiscrepancies.length,
        allWithin420: summary.weeklyCeilingCheck.allWithin420,
        outPath: outPath ?? (checkpointPath ? null : OUT_DEFAULT),
      },
      null,
      2,
    ),
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
