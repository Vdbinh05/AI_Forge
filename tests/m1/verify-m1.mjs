#!/usr/bin/env node
/**
 * Independent Milestone 1 Verification Suite (TESTER-owned).
 * Read-only against production artifacts except executing scripts/import-content/import-upstream.mjs
 * to verify idempotency and non-overwrite invariants.
 *
 * Usage:
 *   node tests/m1/verify-m1.mjs --scope m1-1-5
 *   node tests/m1/verify-m1.mjs --scope all
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';

const REPO_ROOT = path.resolve(import.meta.dirname, '../..');
const UPSTREAM_ROOT = path.join(REPO_ROOT, 'reference/upstream-aifs');
const PINNED_COMMIT = 'f5c9b4ac005ef93cc2200b565387f658660859e9';
const ALLOWED_TRANSLATION_STATUSES = new Set([
  'ORIGINAL_ENGLISH',
  'MACHINE_TRANSLATED',
  'AI_TECHNICALLY_REVIEWED',
  'HUMAN_REVIEWED',
]);

const args = process.argv.slice(2);
const scopeIdx = args.indexOf('--scope');
const SCOPE = scopeIdx >= 0 ? args[scopeIdx + 1] : 'auto';
const SKIP_HTTP = args.includes('--skip-http');

const report = {
  timestamp: new Date().toISOString(),
  scope: SCOPE,
  gates: {},
  failures: [],
  warnings: [],
};

function fail(gate, message, details = null) {
  report.failures.push({ gate, message, details });
}

function warn(gate, message, details = null) {
  report.warnings.push({ gate, message, details });
}

function sha256File(absPath) {
  return crypto.createHash('sha256').update(fs.readFileSync(absPath)).digest('hex');
}

function toPosix(p) {
  return p.replaceAll('\\', '/');
}

function hashTree(dirAbs) {
  const out = {};
  if (!fs.existsSync(dirAbs)) return out;
  const entries = fs
    .readdirSync(dirAbs, { withFileTypes: true })
    .sort((a, b) => a.name.localeCompare(b.name, 'en'));
  for (const entry of entries) {
    const abs = path.join(dirAbs, entry.name);
    if (entry.isDirectory()) {
      Object.assign(out, hashTree(abs));
    } else if (entry.isFile()) {
      out[toPosix(path.relative(REPO_ROOT, abs))] = sha256File(abs);
    }
  }
  return out;
}

function assertInside(rootDir, relPosix) {
  const resolvedRoot = path.resolve(rootDir);
  const resolvedTarget = path.resolve(resolvedRoot, relPosix);
  const rel = path.relative(resolvedRoot, resolvedTarget);
  if (rel.startsWith('..') || path.isAbsolute(rel)) {
    return null;
  }
  return resolvedTarget;
}

async function fetchHttp(url) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  try {
    const res = await fetch(url, {
      redirect: 'follow',
      signal: controller.signal,
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
        Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.9',
      },
    });
    const text = await res.text();
    const headChunk = text.slice(0, 16000);
    const title = (headChunk.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] || '')
      .replace(/\s+/g, ' ')
      .trim();
    const soft404 =
      res.status === 200 &&
      /\b(404|page not found|doesn't exist|not found)\b/i.test(title);
    return {
      url,
      status: res.status,
      finalUrl: res.url,
      redirected: res.redirected,
      bytes: Buffer.byteLength(text, 'utf8'),
      title,
      soft404,
      rawHead: headChunk,
      error: null,
    };
  } catch (err) {
    return {
      url,
      status: 0,
      finalUrl: null,
      redirected: false,
      bytes: 0,
      title: '',
      soft404: false,
      rawHead: '',
      error: String(err),
    };
  } finally {
    clearTimeout(timer);
  }
}

// ============================================================================
// M1-T1: Old Platform Audit
// ============================================================================
async function checkM1T1() {
  const gate = 'M1-T1';
  const auditPath = path.join(REPO_ROOT, 'docs/research/OLD_PLATFORM_AUDIT.md');
  if (!fs.existsSync(auditPath)) {
    fail(gate, 'Missing docs/research/OLD_PLATFORM_AUDIT.md');
    report.gates[gate] = { status: 'FAIL' };
    return;
  }
  const md = fs.readFileSync(auditPath, 'utf8');
  const requiredTerms = [
    'ai-engineering-from-scratch-plum.vercel.app',
    '/course',
    'Math',
    'ML',
    'DL',
    'CV',
    'Transformers',
    'LLM',
    'RAG',
    'Capstone',
    'b127165ab025',
  ];
  const missingTerms = requiredTerms.filter((t) => !md.toLowerCase().includes(t.toLowerCase()));
  if (missingTerms.length > 0) {
    fail(gate, 'OLD_PLATFORM_AUDIT.md missing required sections/terms', missingTerms);
  }

  const liveChecks = [];
  if (!SKIP_HTTP) {
    const urls = [
      'https://ai-engineering-from-scratch-plum.vercel.app/',
      'https://ai-engineering-from-scratch-plum.vercel.app/course',
      'https://ai-engineering-from-scratch-plum.vercel.app/course/lessons/lesson.01.01',
      'https://ai-engineering-from-scratch-plum.vercel.app/course/lessons/lesson.19.01',
      'https://ai-engineering-from-scratch-plum.vercel.app/login',
    ];
    for (const u of urls) {
      const res = await fetchHttp(u);
      const hasBlankLessonDiv = res.rawHead.includes('<div id="lesson-content"></div>') ||
        (u.includes('lesson.19.01') && res.bytes > 0 && !res.rawHead.includes('Terminal-Native Coding Agent'));
      liveChecks.push({
        url: u,
        status: res.status,
        bytes: res.bytes,
        title: res.title,
        blankContentDivObserved: u.includes('lesson.19.01') ? res.rawHead.includes('<div id="lesson-content"></div>') : undefined,
        error: res.error,
      });
      if (u.endsWith('/login')) {
        if (res.status !== 503) {
          warn(gate, `/login returned ${res.status} instead of expected 503`, res.status);
        }
      } else if (res.status !== 200) {
        fail(gate, `Old platform URL returned ${res.status}: ${u}`, res.error);
      }
    }
  }

  report.gates[gate] = {
    status: report.failures.some((f) => f.gate === gate) ? 'FAIL' : 'PASS',
    auditBytes: Buffer.byteLength(md, 'utf8'),
    missingTerms,
    liveChecks,
  };
}

// ============================================================================
// M1-T2: Upstream Clone Pin, Commit History & License Audit
// ============================================================================
function checkM1T2() {
  const gate = 'M1-T2';
  const licReportPath = path.join(REPO_ROOT, 'docs/research/SOURCE_LICENSE_REPORT.md');
  if (!fs.existsSync(licReportPath)) {
    fail(gate, 'Missing docs/research/SOURCE_LICENSE_REPORT.md');
    report.gates[gate] = { status: 'FAIL' };
    return;
  }
  const licReport = fs.readFileSync(licReportPath, 'utf8');

  const git = (argsList) =>
    execFileSync('git', ['-C', UPSTREAM_ROOT, ...argsList], { encoding: 'utf8' }).trim();

  const head = git(['rev-parse', 'HEAD']);
  const origin = git(['remote', 'get-url', 'origin']);
  const porcelain = git(['status', '--porcelain']);
  const isShallow = git(['rev-parse', '--is-shallow-repository']);
  const commitCount = parseInt(git(['rev-list', '--count', '--all']), 10);

  let b127Present = false;
  try {
    git(['cat-file', '-t', 'b127165ab025']);
    b127Present = true;
  } catch {
    b127Present = false;
  }

  if (head !== PINNED_COMMIT) fail(gate, `HEAD mismatch: ${head} !== ${PINNED_COMMIT}`);
  if (!origin.includes('rohitg00/ai-engineering-from-scratch')) fail(gate, `Unexpected origin: ${origin}`);
  if (porcelain !== '') fail(gate, 'reference/upstream-aifs working tree is not clean', porcelain);
  if (isShallow !== 'false') warn(gate, 'Upstream clone is shallow; commit history incomplete');

  const rootLicPath = path.join(UPSTREAM_ROOT, 'LICENSE');
  const rootLicText = fs.existsSync(rootLicPath) ? fs.readFileSync(rootLicPath, 'utf8') : '';
  if (!rootLicText.includes('MIT License')) {
    fail(gate, 'Upstream root LICENSE does not contain MIT License');
  }
  if (!licReport.includes(PINNED_COMMIT) || !licReport.includes('MIT')) {
    fail(gate, 'SOURCE_LICENSE_REPORT.md missing pinned commit or MIT audit');
  }

  // Verify no upstream node_modules or .venv or copied .claude/skills scripts exist in active repo
  const forbiddenUpstreamRuntime = [
    path.join(UPSTREAM_ROOT, 'node_modules'),
    path.join(UPSTREAM_ROOT, '.venv'),
    path.join(REPO_ROOT, 'scripts/agent-machine'),
  ].filter((p) => fs.existsSync(p));
  if (forbiddenUpstreamRuntime.length > 0) {
    fail(gate, 'Forbidden runtime artifacts from upstream detected', forbiddenUpstreamRuntime);
  }

  report.gates[gate] = {
    status: report.failures.some((f) => f.gate === gate) ? 'FAIL' : 'PASS',
    head,
    origin,
    cleanWorkingTree: porcelain === '',
    isShallow,
    commitCount,
    b127PresentInUpstreamHistory: b127Present,
    forbiddenUpstreamRuntime,
  };
}

// ============================================================================
// M1-T3 & M1-T4: Import Idempotency, Non-Overwrite & Provenance
// ============================================================================
function checkM1T3AndT4() {
  const gate3 = 'M1-T3';
  const gate4 = 'M1-T4';
  const importerPath = path.join(REPO_ROOT, 'scripts/import-content/import-upstream.mjs');
  if (!fs.existsSync(importerPath)) {
    fail(gate3, 'Missing scripts/import-content/import-upstream.mjs');
    report.gates[gate3] = { status: 'FAIL' };
    report.gates[gate4] = { status: 'FAIL' };
    return;
  }

  // Static security inspection
  const importerSrc = fs.readFileSync(importerPath, 'utf8');
  const unsafePatterns = ['child_process', 'execSync', 'execFileSync', 'spawn(', 'eval(', 'new Function'];
  const foundUnsafe = unsafePatterns.filter((pat) => importerSrc.includes(pat));
  if (foundUnsafe.length > 0) {
    fail(gate3, 'Importer contains unsafe execution APIs', foundUnsafe);
  }

  const protectedDirs = [
    'content/lessons',
    'content/exercises',
    'content/assessments',
    'content/curriculum',
    'content/career',
    'content/resources',
    'content/english',
    'content/glossary',
    'content/projects',
  ];
  const snapshotProtected = () => {
    const out = {};
    for (const d of protectedDirs) {
      Object.assign(out, hashTree(path.join(REPO_ROOT, d)));
    }
    return out;
  };
  const snapshotImported = () => {
    const out = hashTree(path.join(REPO_ROOT, 'content/imported'));
    const summaryAbs = path.join(REPO_ROOT, 'docs/research/IMPORT_SUMMARY.json');
    if (fs.existsSync(summaryAbs)) {
      out['docs/research/IMPORT_SUMMARY.json'] = sha256File(summaryAbs);
    }
    return out;
  };

  const protBefore = snapshotProtected();
  const baselineImported = snapshotImported();

  execFileSync('node', [importerPath], { cwd: REPO_ROOT, stdio: 'pipe' });
  const run1 = snapshotImported();
  const protAfter1 = snapshotProtected();

  execFileSync('node', [importerPath], { cwd: REPO_ROOT, stdio: 'pipe' });
  const run2 = snapshotImported();
  const protAfter2 = snapshotProtected();

  const keys1 = Object.keys(run1).sort();
  const keys2 = Object.keys(run2).sort();
  const sameKeys = JSON.stringify(keys1) === JSON.stringify(keys2);
  const diffRun1VsRun2 = keys1.filter((k) => run1[k] !== run2[k]);
  const diffBaselineVsRun1 = Object.keys(baselineImported)
    .sort()
    .filter((k) => baselineImported[k] !== run1[k]);
  const protectedChanged =
    JSON.stringify(protBefore) !== JSON.stringify(protAfter1) ||
    JSON.stringify(protBefore) !== JSON.stringify(protAfter2);

  if (!sameKeys || diffRun1VsRun2.length > 0 || keys1.length === 0) {
    fail(gate3, 'Import pipeline is NOT idempotent across two consecutive runs', {
      sameKeys,
      diffRun1VsRun2,
    });
  }
  if (diffBaselineVsRun1.length > 0) {
    warn(gate3, 'Baseline output on disk differed from fresh Run 1', diffBaselineVsRun1);
  }
  if (protectedChanged) {
    fail(gate3, 'Importer modified protected content/ directories outside content/imported/');
  }

  // Validate manifest, index, chunks, counts, zero duplicates, provenance
  const manifestPath = path.join(REPO_ROOT, 'content/imported/manifest.json');
  const indexPath = path.join(REPO_ROOT, 'content/imported/index.json');
  const summaryPath = path.join(REPO_ROOT, 'docs/research/IMPORT_SUMMARY.json');
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  const index = JSON.parse(fs.readFileSync(indexPath, 'utf8'));
  const summary = JSON.parse(fs.readFileSync(summaryPath, 'utf8'));

  const manifestIds = manifest.lessons.map((l) => l.id);
  const indexIds = index.lessons.map((l) => l.id);
  const uniqueManifestIds = new Set(manifestIds);
  const uniqueIndexIds = new Set(indexIds);

  if (uniqueManifestIds.size !== manifestIds.length) {
    fail(gate3, `Duplicate IDs in manifest.json: ${manifestIds.length} vs ${uniqueManifestIds.size}`);
  }
  if (uniqueIndexIds.size !== indexIds.length) {
    fail(gate3, `Duplicate IDs in index.json: ${indexIds.length} vs ${uniqueIndexIds.size}`);
  }
  if (JSON.stringify([...uniqueManifestIds].sort()) !== JSON.stringify([...uniqueIndexIds].sort())) {
    fail(gate3, 'Lesson ID sets differ between manifest.json and index.json');
  }

  const chunkIds = [];
  let provenanceErrors = 0;
  let missingOriginalPaths = 0;
  let invalidTranslationStatuses = 0;
  let totalPyFiles = 0;
  let totalQuiz = 0;
  let totalExercises = 0;
  let totalAssets = 0;
  let totalEstMinutes = 0;
  const provenanceSampleErrors = [];

  for (const phaseMeta of manifest.phases) {
    const chunkAbs = assertInside(REPO_ROOT, phaseMeta.chunkFile);
    if (!chunkAbs || !fs.existsSync(chunkAbs)) {
      fail(gate3, `Missing phase chunk file: ${phaseMeta.chunkFile}`);
      continue;
    }
    const chunk = JSON.parse(fs.readFileSync(chunkAbs, 'utf8'));
    if (chunk.lessons.length !== phaseMeta.lessonCount) {
      fail(gate3, `Phase lessonCount mismatch in ${phaseMeta.chunkFile}`);
    }
    for (const rec of chunk.lessons) {
      chunkIds.push(rec.id);
      totalPyFiles += (rec.pythonFiles || []).length;
      totalQuiz += (rec.quiz || []).length;
      totalExercises += (rec.exercises || []).length;
      totalAssets += (rec.assets || []).length;
      totalEstMinutes += rec.estMinutes || 0;

      const badFields = [];
      if (!rec.sourceRepo || !rec.sourceRepo.includes('rohitg00/ai-engineering-from-scratch')) {
        badFields.push('sourceRepo');
      }
      if (rec.sourceCommit !== PINNED_COMMIT) badFields.push('sourceCommit');
      if (!rec.originalPath) badFields.push('originalPath');
      else {
        const origAbs = assertInside(UPSTREAM_ROOT, rec.originalPath);
        if (!origAbs || !fs.existsSync(origAbs)) {
          missingOriginalPaths++;
          badFields.push(`originalPath-missing(${rec.originalPath})`);
        }
      }
      if (!rec.license) badFields.push('license');
      if (!rec.importDate || Number.isNaN(Date.parse(rec.importDate))) badFields.push('importDate');
      if (!ALLOWED_TRANSLATION_STATUSES.has(rec.translationStatus)) {
        invalidTranslationStatuses++;
        badFields.push(`translationStatus(${rec.translationStatus})`);
      } else if (rec.translationStatus !== 'ORIGINAL_ENGLISH') {
        // Upstream import should honestly remain ORIGINAL_ENGLISH
        invalidTranslationStatuses++;
        badFields.push(`dishonestTranslationStatus(${rec.translationStatus})`);
      }
      if (!rec.reviewStatus) badFields.push('reviewStatus');
      if (!rec.title || !rec.markdown) badFields.push('title/markdown');
      if (!Array.isArray(rec.sections) || rec.sections.length === 0) badFields.push('sections');
      for (const q of rec.quiz || []) {
        if (!Array.isArray(q.options) || q.correctIndex < 0 || q.correctIndex >= q.options.length) {
          badFields.push(`quiz-bounds(${q.index})`);
        }
      }

      for (const py of rec.pythonFiles || []) {
        const pyAbs = assertInside(UPSTREAM_ROOT, py.originalPath);
        if (!pyAbs || !fs.existsSync(pyAbs)) {
          missingOriginalPaths++;
          badFields.push(`py-missing(${py.originalPath})`);
        }
      }
      for (const ast of rec.assets || []) {
        const astAbs = assertInside(UPSTREAM_ROOT, ast.originalPath);
        if (!astAbs || !fs.existsSync(astAbs)) {
          missingOriginalPaths++;
          badFields.push(`asset-missing(${ast.originalPath})`);
        }
      }

      if (badFields.length > 0) {
        provenanceErrors++;
        if (provenanceSampleErrors.length < 10) {
          provenanceSampleErrors.push({ id: rec.id, badFields });
        }
      }
    }
  }

  const uniqueChunkIds = new Set(chunkIds);
  if (uniqueChunkIds.size !== chunkIds.length) {
    fail(gate3, `Duplicate IDs across phase chunks: ${chunkIds.length} vs ${uniqueChunkIds.size}`);
  }
  if (JSON.stringify([...uniqueChunkIds].sort()) !== JSON.stringify([...uniqueManifestIds].sort())) {
    fail(gate3, 'Chunk ID set does not match manifest ID set');
  }

  const recomputedTotals = {
    phases: manifest.phases.length,
    lessons: chunkIds.length,
    pythonFiles: totalPyFiles,
    quizQuestions: totalQuiz,
    exercises: totalExercises,
    assets: totalAssets,
    estimatedMinutes: totalEstMinutes,
  };
  if (JSON.stringify(recomputedTotals) !== JSON.stringify(summary.totals)) {
    fail(gate3, 'IMPORT_SUMMARY.json totals mismatch recomputed chunk totals', {
      recomputedTotals,
      summaryTotals: summary.totals,
    });
  }

  if (provenanceErrors > 0) {
    fail(gate4, `Provenance/completeness errors in ${provenanceErrors} records`, provenanceSampleErrors);
  }

  report.gates[gate3] = {
    status: report.failures.some((f) => f.gate === gate3) ? 'FAIL' : 'PASS',
    outputFilesHashed: keys1.length,
    idempotentRun1VsRun2: sameKeys && diffRun1VsRun2.length === 0,
    baselineParity: diffBaselineVsRun1.length === 0,
    protectedDirsUntouched: !protectedChanged,
    recomputedTotals,
  };
  report.gates[gate4] = {
    status: report.failures.some((f) => f.gate === gate4) ? 'FAIL' : 'PASS',
    lessonsAudited: chunkIds.length,
    provenanceErrors,
    missingOriginalPaths,
    invalidTranslationStatuses,
  };
}

// ============================================================================
// M1-T5: SOURCE_CATALOG.json Schema & Live HTTP Verification
// ============================================================================
async function checkM1T5() {
  const gate = 'M1-T5';
  const catalogPath = path.join(REPO_ROOT, 'content/resources/SOURCE_CATALOG.json');
  if (!fs.existsSync(catalogPath)) {
    fail(gate, 'Missing content/resources/SOURCE_CATALOG.json');
    report.gates[gate] = { status: 'FAIL' };
    return null;
  }
  const catalog = JSON.parse(fs.readFileSync(catalogPath, 'utf8'));
  const sources = catalog.sources || [];
  if (sources.length === 0) {
    fail(gate, 'SOURCE_CATALOG.json has zero sources');
    report.gates[gate] = { status: 'FAIL' };
    return catalog;
  }

  // Check exact Section 1.4 URLs from SPEC_DETAILS.md
  const specPath = path.join(REPO_ROOT, 'docs/overnight/SPEC_DETAILS.md');
  let missingSpecUrls = [];
  if (fs.existsSync(specPath)) {
    const specText = fs.readFileSync(specPath, 'utf8');
    const sec2Match = specText.match(/## 2\. Exact Section 1\.4[\s\S]*?## 3\./);
    if (sec2Match) {
      const expectedUrls = [...sec2Match[0].matchAll(/`(https:\/\/[^`]+)`/g)].map((m) => m[1]);
      const catalogUrlSet = new Set(sources.map((s) => s.url));
      missingSpecUrls = expectedUrls.filter((u) => !catalogUrlSet.has(u));
      if (missingSpecUrls.length > 0) {
        fail(gate, 'SOURCE_CATALOG.json missing Section 1.4 URLs from SPEC_DETAILS.md', missingSpecUrls);
      }
    }
  }

  const schemaErrors = [];
  const seenIds = new Set();
  for (const s of sources) {
    const missing = [];
    if (!s.id || seenIds.has(s.id)) missing.push('id');
    seenIds.add(s.id);
    if (!s.url || !s.url.startsWith('https://') || /example\.com|localhost|todo|tbd/i.test(s.url)) {
      missing.push('url');
    }
    if (!s.org) missing.push('org');
    if (!s.credibility) missing.push('credibility');
    if (!s.chapters || (Array.isArray(s.chapters) && s.chapters.length === 0)) missing.push('chapters');
    if (!s.difficulty) missing.push('difficulty');
    if (typeof s.estMinutes !== 'number' || s.estMinutes <= 0) missing.push('estMinutes');
    if (!s.license) missing.push('license');
    if (!Array.isArray(s.linkedLessonIds) || s.linkedLessonIds.length === 0) missing.push('linkedLessonIds');
    if (!s.verifiedAt || Number.isNaN(Date.parse(s.verifiedAt))) missing.push('verifiedAt');
    if (typeof s.httpStatus !== 'number') missing.push('httpStatus');
    if (missing.length > 0) schemaErrors.push({ id: s.id, missing });
  }
  if (schemaErrors.length > 0) {
    fail(gate, `Schema errors in ${schemaErrors.length} SOURCE_CATALOG entries`, schemaErrors);
  }

  const httpResults = [];
  if (!SKIP_HTTP) {
    for (let i = 0; i < sources.length; i += 6) {
      const batch = sources.slice(i, i + 6);
      const resList = await Promise.all(batch.map((s) => fetchHttp(s.url).then((r) => ({ s, r }))));
      for (const { s, r } of resList) {
        const ok = r.status >= 200 && r.status < 400 && !r.soft404;
        httpResults.push({
          id: s.id,
          url: s.url,
          declaredStatus: s.httpStatus,
          liveStatus: r.status,
          finalUrl: r.finalUrl,
          redirected: r.redirected,
          soft404: r.soft404,
          title: r.title,
          error: r.error,
        });
        if (!ok) {
          fail(gate, `Live HTTP check failed for ${s.id} (${s.url}): status=${r.status}, soft404=${r.soft404}`, r.error);
        } else if (r.status !== s.httpStatus) {
          warn(gate, `Status mismatch for ${s.id}: declared ${s.httpStatus}, live ${r.status}`);
        }
      }
    }
  }

  report.gates[gate] = {
    status: report.failures.some((f) => f.gate === gate) ? 'FAIL' : 'PASS',
    totalSources: sources.length,
    categories: [...new Set(sources.map((s) => s.category))],
    missingSpecUrls,
    schemaErrors,
    httpChecked: httpResults.length,
    httpFailures: httpResults.filter((x) => x.liveStatus < 200 || x.liveStatus >= 400 || x.soft404),
    httpResults,
  };
  return catalog;
}

// ============================================================================
// M1-T6: CAREER_SKILL_MATRIX.json Provenance & Live HTTP Verification
// ============================================================================
async function checkM1T6() {
  const gate = 'M1-T6';
  const matrixPath = path.join(REPO_ROOT, 'content/career/CAREER_SKILL_MATRIX.json');
  if (!fs.existsSync(matrixPath)) {
    fail(gate, 'Missing content/career/CAREER_SKILL_MATRIX.json');
    report.gates[gate] = { status: 'FAIL' };
    return null;
  }
  const matrix = JSON.parse(fs.readFileSync(matrixPath, 'utf8'));
  const tracks = matrix.tracks || [];
  const targetCodes = tracks.map((t) => t.target_code);
  for (const reqCode of ['Target A', 'Target B', 'Target C']) {
    if (!targetCodes.includes(reqCode)) {
      fail(gate, `Missing career track ${reqCode}`);
    }
  }

  const allowedEpistemic = new Set([
    'VERIFIED_MANDATORY',
    'VERIFIED_PREFERRED',
    'HISTORICAL',
    'INFERRED_PREPARATION',
    'UNKNOWN_UNVERIFIED',
    'VERIFIED',
    'INFERRED',
    'UNKNOWN',
  ]);

  const urlToReqs = new Map();
  let reqCount = 0;
  const reqErrors = [];
  let hasAssessEngMastery = false;

  for (const track of tracks) {
    for (const req of track.requirements || []) {
      reqCount++;
      const bad = [];
      if (!req.id) bad.push('id');
      if (!allowedEpistemic.has(req.epistemic_status)) bad.push(`epistemic_status(${req.epistemic_status})`);
      if (!Array.isArray(req.skillIds) || req.skillIds.length === 0) bad.push('skillIds');
      if (!Array.isArray(req.lessonIds) || req.lessonIds.length === 0) bad.push('lessonIds');
      if (!Array.isArray(req.assessmentIds) || req.assessmentIds.length === 0) bad.push('assessmentIds');
      else if (req.assessmentIds.includes('assess-eng-mastery')) hasAssessEngMastery = true;
      if (!Array.isArray(req.projectIds) || req.projectIds.length === 0) bad.push('projectIds');
      if (!req.source_url || !req.source_url.startsWith('https://')) bad.push('source_url');
      else {
        if (!urlToReqs.has(req.source_url)) urlToReqs.set(req.source_url, []);
        urlToReqs.get(req.source_url).push(req.id);
      }
      if (
        (req.source_url || '').includes('fptjobs.com/') &&
        (req.epistemic_status === 'VERIFIED_MANDATORY' || req.epistemic_status === 'VERIFIED_PREFERRED')
      ) {
        bad.push('expired-fptjobs-labeled-VERIFIED');
      }
      const noteUrls = [...String(req.source_note || '').matchAll(/https:\/\/[^\s),;]+/g)].map((m) =>
        m[0].replace(/[.'"]+$/, ''),
      );
      for (const extraUrl of [...noteUrls, ...(Array.isArray(req.source_urls) ? req.source_urls : [])]) {
        if (!urlToReqs.has(extraUrl)) urlToReqs.set(extraUrl, []);
        urlToReqs.get(extraUrl).push(req.id);
      }
      if (bad.length > 0) reqErrors.push({ id: req.id, bad });
    }
  }
  if (!hasAssessEngMastery) {
    fail(gate, 'CAREER_SKILL_MATRIX.json does not link assess-eng-mastery in any requirement');
  }
  if (reqErrors.length > 0) {
    fail(gate, 'CAREER_SKILL_MATRIX requirement schema errors', reqErrors);
  }

  const httpResults = [];
  if (!SKIP_HTTP) {
    for (const [url, reqIds] of urlToReqs.entries()) {
      const r = await fetchHttp(url);
      httpResults.push({
        url,
        reqIds,
        liveStatus: r.status,
        finalUrl: r.finalUrl,
        redirected: r.redirected,
        soft404: r.soft404,
        title: r.title,
        error: r.error,
      });
      if (r.status === 404 || r.status === 410 || r.status >= 500 || r.status === 0 || r.soft404) {
        fail(gate, `Career source URL failed live HTTP check: ${url} (status=${r.status}, soft404=${r.soft404})`, r.error);
      } else if (r.status === 403 || r.status === 429) {
        warn(gate, `Career URL returned bot/access status ${r.status} (verify provenance honesty): ${url}`, reqIds);
      }
    }
  }

  report.gates[gate] = {
    status: report.failures.some((f) => f.gate === gate) ? 'FAIL' : 'PASS',
    tracks: tracks.map((t) => ({ id: t.id, target: t.target_code, requirements: (t.requirements || []).length })),
    totalRequirements: reqCount,
    reqErrors,
    httpResults,
  };
  return matrix;
}

// ============================================================================
// M1-T7 & M1-T8: CURRICULUM_GRAPH.json, Specs & WEEKLY_PLAN.json
// ============================================================================
function checkM1T7AndT8(catalog, careerMatrix) {
  const gate7 = 'M1-T7';
  const gate8 = 'M1-T8';

  const requiredDocs = [
    'docs/research/PRODUCT_SPEC.md',
    'docs/research/CURRICULUM_SPEC.md',
    'docs/research/DIAGNOSTIC_SPEC.md',
  ];
  const missingDocs = requiredDocs.filter((d) => {
    const abs = path.join(REPO_ROOT, d);
    return !fs.existsSync(abs) || fs.readFileSync(abs, 'utf8').trim().length < 200;
  });
  if (missingDocs.length > 0) {
    fail(gate7, 'Missing or empty M1-6 spec docs', missingDocs);
  }

  const graphPath = path.join(REPO_ROOT, 'content/curriculum/CURRICULUM_GRAPH.json');
  const planPath = path.join(REPO_ROOT, 'content/curriculum/WEEKLY_PLAN.json');
  if (!fs.existsSync(graphPath)) fail(gate7, 'Missing content/curriculum/CURRICULUM_GRAPH.json');
  if (!fs.existsSync(planPath)) fail(gate8, 'Missing content/curriculum/WEEKLY_PLAN.json');

  if (!fs.existsSync(graphPath) || !fs.existsSync(planPath)) {
    report.gates[gate7] = { status: 'FAIL', missingDocs };
    report.gates[gate8] = { status: 'FAIL' };
    return;
  }

  const graph = JSON.parse(fs.readFileSync(graphPath, 'utf8'));
  const plan = JSON.parse(fs.readFileSync(planPath, 'utf8'));

  // Extract all prerequisite-bearing entities (nodes/lessons + assessments + projects)
  const rawLessons = Array.isArray(graph.nodes)
    ? graph.nodes
    : Array.isArray(graph.lessons)
      ? graph.lessons
      : Object.values(graph.nodesById || {});
  const rawAssessments = Array.isArray(graph.assessments) ? graph.assessments : [];
  const rawProjects = Array.isArray(graph.projects) ? graph.projects : [];
  const rawNodes = [...rawLessons, ...rawAssessments, ...rawProjects];

  const nodeMap = new Map();
  const duplicateIds = [];
  const invalidDurations = [];
  for (const n of rawNodes) {
    if (!n || !n.id) continue;
    if (nodeMap.has(n.id)) duplicateIds.push(n.id);
    nodeMap.set(n.id, n);
    if (typeof n.estMinutes !== 'number' || n.estMinutes <= 0) {
      invalidDurations.push({ id: n.id, estMinutes: n.estMinutes });
    }
  }
  if (rawNodes.length === 0) {
    fail(gate7, 'CURRICULUM_GRAPH.json has 0 extractable graph nodes (check nodes/lessons array key)');
  }
  if (duplicateIds.length > 0) {
    fail(gate7, 'Duplicate node IDs in CURRICULUM_GRAPH.json', duplicateIds);
  }
  if (invalidDurations.length > 0) {
    fail(gate7, 'Graph entities missing positive numeric estMinutes', invalidDurations);
  }

  // Validate phaseIds & skillIds referential integrity inside CURRICULUM_GRAPH.json
  const phaseIdSet = new Set((graph.phases || []).map((p) => p.id));
  const skillIdSet = new Set((graph.skills || []).map((s) => s.id));
  const danglingPhaseRefs = [];
  const danglingSkillRefs = [];
  for (const s of graph.skills || []) {
    if (phaseIdSet.size > 0 && !phaseIdSet.has(s.phaseId)) {
      danglingPhaseRefs.push({ id: s.id, phaseId: s.phaseId });
    }
  }
  for (const [id, n] of nodeMap.entries()) {
    if (phaseIdSet.size > 0 && !phaseIdSet.has(n.phaseId)) {
      danglingPhaseRefs.push({ id, phaseId: n.phaseId });
    }
    if (!Array.isArray(n.skillIds) || n.skillIds.length === 0) {
      danglingSkillRefs.push({ id, reason: 'empty skillIds' });
    } else if (skillIdSet.size > 0) {
      for (const sid of n.skillIds) {
        if (!skillIdSet.has(sid)) danglingSkillRefs.push({ id, missingSkillId: sid });
      }
    }
  }
  if (danglingPhaseRefs.length > 0) fail(gate7, 'Dangling phaseId references in CURRICULUM_GRAPH.json', danglingPhaseRefs);
  if (danglingSkillRefs.length > 0) fail(gate7, 'Dangling or empty skillIds in CURRICULUM_GRAPH.json', danglingSkillRefs);

  // Verify canonical modules array, lesson moduleId, and unified executionRuntime enum
  const ALLOWED_RUNTIMES = new Set([
    'PYODIDE_BROWSER',
    'LOCAL_PYTHON_CPU',
    'LOCAL_RTX4060_GPU',
    'LOCAL_WSL2_DOCKER',
  ]);
  const rawModules = Array.isArray(graph.modules) ? graph.modules : [];
  const moduleIdSet = new Set();
  const duplicateModuleIds = [];
  for (const mod of rawModules) {
    if (!mod || !mod.id) continue;
    if (moduleIdSet.has(mod.id)) duplicateModuleIds.push(mod.id);
    moduleIdSet.add(mod.id);
    if (phaseIdSet.size > 0 && !phaseIdSet.has(mod.phaseId)) {
      danglingPhaseRefs.push({ id: mod.id, phaseId: mod.phaseId });
    }
  }
  if (rawModules.length === 0) {
    fail(gate7, 'CURRICULUM_GRAPH.json missing canonical modules array');
  }
  if (duplicateModuleIds.length > 0) {
    fail(gate7, 'Duplicate module IDs in CURRICULUM_GRAPH.json', duplicateModuleIds);
  }
  const missingModuleRefs = [];
  const invalidRuntimes = [];
  for (const lesson of rawLessons) {
    if (!lesson.moduleId || !moduleIdSet.has(lesson.moduleId)) {
      missingModuleRefs.push({ id: lesson.id, moduleId: lesson.moduleId || null });
    }
    if (!ALLOWED_RUNTIMES.has(lesson.executionRuntime)) {
      invalidRuntimes.push({ id: lesson.id, executionRuntime: lesson.executionRuntime || null });
    }
  }
  if (missingModuleRefs.length > 0) {
    fail(gate7, `Lessons missing valid moduleId (${missingModuleRefs.length})`, missingModuleRefs.slice(0, 15));
  }
  if (invalidRuntimes.length > 0) {
    fail(gate7, `Lessons with non-canonical executionRuntime (${invalidRuntimes.length})`, invalidRuntimes.slice(0, 15));
  }

  // Verify PRODUCT_SPEC.md and DIAGNOSTIC_SPEC.md contract parity
  const productSpecPath = path.join(REPO_ROOT, 'docs/research/PRODUCT_SPEC.md');
  const diagSpecPath = path.join(REPO_ROOT, 'docs/research/DIAGNOSTIC_SPEC.md');
  if (fs.existsSync(productSpecPath)) {
    const prodMd = fs.readFileSync(productSpecPath, 'utf8');
    const missingRuntimesInSpec = [...ALLOWED_RUNTIMES].filter((rt) => !prodMd.includes(rt));
    if (missingRuntimesInSpec.length > 0) {
      fail(gate7, 'PRODUCT_SPEC.md missing canonical executionRuntime enums', missingRuntimesInSpec);
    }
  }
  if (fs.existsSync(diagSpecPath)) {
    const diagMd = fs.readFileSync(diagSpecPath, 'utf8');
    for (const token of ['phase-05', 'phase-06', 'track-a', 'aiDependencyRisk', 'LOW', 'MEDIUM', 'HIGH']) {
      if (!diagMd.includes(token)) {
        fail(gate7, `DIAGNOSTIC_SPEC.md missing required token: ${token}`);
      }
    }
  }

  // Collect all known IDs across layers (skills, lessons, assessments, projects, modules, phases)
  const allKnownIds = new Set(nodeMap.keys());
  for (const collectionKey of ['skills', 'lessons', 'modules', 'assessments', 'projects', 'phases', 'tracks']) {
    const arr = graph[collectionKey];
    if (Array.isArray(arr)) {
      for (const item of arr) {
        if (item && item.id) allKnownIds.add(item.id);
      }
    }
  }

  // Verify Phases 0..11 + Track A + Track B coverage
  const serializedGraph = JSON.stringify(graph).toLowerCase();
  const missingTracksOrPhases = [];
  for (let p = 0; p <= 11; p++) {
    const pPad = String(p).padStart(2, '0');
    const hasPhase =
      serializedGraph.includes(`phase-${pPad}`) ||
      serializedGraph.includes(`phase ${p}`) ||
      serializedGraph.includes(`p${pPad}`);
    if (!hasPhase) missingTracksOrPhases.push(`phase-${pPad}`);
  }
  if (!serializedGraph.includes('track a') && !serializedGraph.includes('dsa')) {
    missingTracksOrPhases.push('track-a-dsa');
  }
  if (!serializedGraph.includes('track b') && !serializedGraph.includes('english')) {
    missingTracksOrPhases.push('track-b-english');
  }
  if (missingTracksOrPhases.length > 0) {
    fail(gate7, 'CURRICULUM_GRAPH.json missing expected Phases 0-11 or Tracks A/B', missingTracksOrPhases);
  }

  // Build prerequisite edges (prereq -> node)
  const getPrereqs = (n) => n.prerequisites || n.prerequisiteIds || n.prereqs || [];
  const adj = new Map();
  const inDegree = new Map();
  const selfLoops = [];
  const danglingPrereqs = [];

  for (const id of nodeMap.keys()) {
    adj.set(id, []);
    inDegree.set(id, 0);
  }
  for (const [id, n] of nodeMap.entries()) {
    for (const p of getPrereqs(n)) {
      if (p === id) selfLoops.push(id);
      if (!nodeMap.has(p)) {
        danglingPrereqs.push({ node: id, missingPrereq: p });
      } else {
        adj.get(p).push(id);
        inDegree.set(id, inDegree.get(id) + 1);
      }
    }
  }

  if (selfLoops.length > 0) fail(gate7, 'Self-loops detected in CURRICULUM_GRAPH.json', selfLoops);
  if (danglingPrereqs.length > 0) fail(gate7, 'Dangling prerequisites in CURRICULUM_GRAPH.json', danglingPrereqs);

  // Kahn's topological sort
  const queue = [];
  for (const [id, deg] of inDegree.entries()) {
    if (deg === 0) queue.push(id);
  }
  const topoOrder = [];
  const remDeg = new Map(inDegree);
  while (queue.length > 0) {
    const u = queue.shift();
    topoOrder.push(u);
    for (const v of adj.get(u)) {
      remDeg.set(v, remDeg.get(v) - 1);
      if (remDeg.get(v) === 0) queue.push(v);
    }
  }

  // 3-color DFS cycle path reconstruction
  const color = new Map(); // 0=unvisited, 1=visiting, 2=visited
  const stack = [];
  const cycles = [];
  function dfsCycle(u) {
    color.set(u, 1);
    stack.push(u);
    for (const v of adj.get(u)) {
      const c = color.get(v) || 0;
      if (c === 1) {
        const idx = stack.indexOf(v);
        cycles.push([...stack.slice(idx), v]);
      } else if (c === 0) {
        dfsCycle(v);
      }
    }
    stack.pop();
    color.set(u, 2);
  }
  for (const id of nodeMap.keys()) {
    if ((color.get(id) || 0) === 0) dfsCycle(id);
  }

  if (cycles.length > 0 || topoOrder.length !== nodeMap.size) {
    fail(gate7, `CURRICULUM_GRAPH.json contains cycles! topo=${topoOrder.length}/${nodeMap.size}`, cycles);
  }

  // Root reachability (BFS from all inDegree===0 roots)
  const roots = [...inDegree.entries()].filter(([, d]) => d === 0).map(([id]) => id);
  const reachable = new Set(roots);
  const bfsQ = [...roots];
  while (bfsQ.length > 0) {
    const u = bfsQ.shift();
    for (const v of adj.get(u)) {
      if (!reachable.has(v)) {
        reachable.add(v);
        bfsQ.push(v);
      }
    }
  }
  const unreachable = [...nodeMap.keys()].filter((id) => !reachable.has(id));
  if (unreachable.length > 0) {
    fail(gate7, `Unreachable nodes from entry roots (${unreachable.length})`, unreachable);
  }

  // Core phase monotonicity check (no core phase node depends on strictly higher phase number)
  const phaseNumMap = new Map((graph.phases || []).map((p) => [p.id, p.number]));
  const corePhaseInversions = [];
  for (const [id, n] of nodeMap.entries()) {
    const np = phaseNumMap.get(n.phaseId);
    if (typeof np !== 'number') continue;
    for (const pid of getPrereqs(n)) {
      const pNode = nodeMap.get(pid);
      const pp = pNode ? phaseNumMap.get(pNode.phaseId) : null;
      if (typeof pp === 'number' && pp > np) {
        corePhaseInversions.push({ node: id, nodePhase: np, prereq: pid, prereqPhase: pp });
      }
    }
  }
  if (corePhaseInversions.length > 0) {
    fail(gate7, `Core phase prerequisite inversions (${corePhaseInversions.length})`, corePhaseInversions);
  }

  // Non-sink mastery gate invariants (Fix 1)
  const sinkAssessments = [];
  for (const gateId of [
    'assess-diag-00',
    'assess-p01-mastery',
    'assess-p02-mastery',
    'assess-p03-mastery',
    'assess-p04-mastery',
    'assess-p05-mastery',
    'assess-p06-mastery',
    'assess-p07-mastery',
    'assess-p08-mastery',
    'assess-p09-mastery',
    'assess-p10-mastery',
  ]) {
    if (!nodeMap.has(gateId) || (adj.get(gateId) || []).length === 0) {
      sinkAssessments.push(gateId);
    }
  }
  if (sinkAssessments.length > 0) {
    fail(gate7, 'Mastery gates remain dead-end sinks (0 dependents)', sinkAssessments);
  }
  for (const [targetId, expectedPrereqs] of [
    ['assess-p01-mastery', ['mini-p01-cli-tracker']],
    ['assess-p02-mastery', ['mini-p02-data-cleaner']],
    ['assess-p03-mastery', ['mini-p03-linalg-numpy-engine']],
    ['assess-p04-mastery', ['mini-p04-sklearn-exp']],
    ['assess-p05-mastery', ['mini-p05-pytorch-loop']],
    ['assess-p06-mastery', ['proj-1-image-classifier']],
    ['assess-p07-mastery', ['proj-2-visual-search']],
    ['assess-p08-mastery', ['proj-3-rag-system']],
    ['lesson-p04-01', ['assess-p03-mastery']],
    ['lesson-p05-01', ['assess-p03-mastery', 'assess-p04-mastery']],
    ['proj-research-ext', ['assess-p11-mastery', 'lesson-p09-08', 'lesson-p10-06']],
  ]) {
    const targetNode = nodeMap.get(targetId);
    const targetPrereqs = new Set(targetNode ? getPrereqs(targetNode) : []);
    for (const expP of expectedPrereqs) {
      if (!targetPrereqs.has(expP)) {
        fail(gate7, `Missing required Fix 1 prerequisite edge: ${expP} -> ${targetId}`);
      }
    }
  }

  // Cross-check SOURCE_CATALOG.linkedLessonIds and CAREER_SKILL_MATRIX IDs against graph known IDs
  const missingCatalogLinks = [];
  if (catalog?.sources) {
    for (const s of catalog.sources) {
      for (const lid of s.linkedLessonIds || []) {
        if (!allKnownIds.has(lid)) missingCatalogLinks.push({ sourceId: s.id, lessonId: lid });
      }
    }
  }
  const missingCareerRefs = [];
  if (careerMatrix?.tracks) {
    for (const t of careerMatrix.tracks) {
      for (const r of t.requirements || []) {
        for (const k of ['skillIds', 'lessonIds', 'assessmentIds', 'projectIds']) {
          for (const refId of r[k] || []) {
            if (!allKnownIds.has(refId)) {
              missingCareerRefs.push({ reqId: r.id, field: k, refId });
            }
          }
        }
      }
    }
  }
  if (missingCatalogLinks.length > 0) {
    warn(gate7, `SOURCE_CATALOG linkedLessonIds missing from CURRICULUM_GRAPH (${missingCatalogLinks.length})`, missingCatalogLinks.slice(0, 15));
  }
  if (missingCareerRefs.length > 0) {
    fail(gate7, `CAREER_SKILL_MATRIX IDs missing from CURRICULUM_GRAPH (${missingCareerRefs.length})`, missingCareerRefs.slice(0, 20));
  }

  report.gates[gate7] = {
    status: report.failures.some((f) => f.gate === gate7) ? 'FAIL' : 'PASS',
    missingDocs,
    lessonCount: rawLessons.length,
    assessmentCount: rawAssessments.length,
    projectCount: rawProjects.length,
    moduleCount: moduleIdSet.size,
    skillCount: skillIdSet.size,
    phaseCount: phaseIdSet.size,
    nodeCount: nodeMap.size,
    allKnownIdCount: allKnownIds.size,
    rootCount: roots.length,
    roots,
    topoSortedCount: topoOrder.length,
    cycleCount: cycles.length,
    unreachableCount: unreachable.length,
    corePhaseInversionsCount: corePhaseInversions.length,
    sinkAssessmentsCount: sinkAssessments.length,
    missingCatalogLinksCount: missingCatalogLinks.length,
    missingCareerRefsCount: missingCareerRefs.length,
  };

  // Weekly Plan <= 420m/wk Audit
  const weeks = Array.isArray(plan.weeks) ? plan.weeks : [];
  if (weeks.length === 0) {
    fail(gate8, 'WEEKLY_PLAN.json has 0 weeks');
    report.gates[gate8] = { status: 'FAIL' };
    return;
  }

  const weekAudits = [];
  const entitySchedule = new Map(); // id -> { minWeek, maxWeek, firstOrder, lastOrder, totalMinutes }
  const unknownPlanRefs = [];
  let sumWeeks1To12 = 0;
  let sumAllWeeks = 0;

  for (const w of weeks) {
    const weekNum = w.week ?? w.weekNumber;
    let leafMinutes = 0;
    let reviewMinutes = 0;
    let lessonCount = 0;
    const itemCollections = ['sessions', 'items', 'activities', 'tasks', 'blocks', 'lessons'];
    let foundArray = false;
    let seqIdx = 0;
    for (const key of itemCollections) {
      if (Array.isArray(w[key])) {
        foundArray = true;
        for (const item of w[key]) {
          seqIdx++;
          const mins =
            typeof item === 'object' && item !== null
              ? Number(item.minutes ?? item.estMinutes ?? item.durationMinutes ?? 0)
              : 0;
          leafMinutes += mins;
          const refId = item?.refId || item?.lessonId || item?.nodeId || item?.id;
          const kind = item?.kind || 'lesson';
          if (kind === 'review') reviewMinutes += mins;
          if (kind === 'lesson') lessonCount++;
          if (refId && kind !== 'review') {
            if (!nodeMap.has(refId)) {
              unknownPlanRefs.push({ week: weekNum, refId, kind });
            }
            const orderKey = weekNum * 1000 + seqIdx;
            const prev = entitySchedule.get(refId) || {
              minWeek: weekNum,
              maxWeek: weekNum,
              firstOrder: orderKey,
              lastOrder: orderKey,
              totalMinutes: 0,
            };
            prev.minWeek = Math.min(prev.minWeek, weekNum);
            prev.maxWeek = Math.max(prev.maxWeek, weekNum);
            prev.firstOrder = Math.min(prev.firstOrder, orderKey);
            prev.lastOrder = Math.max(prev.lastOrder, orderKey);
            prev.totalMinutes += mins;
            entitySchedule.set(refId, prev);
          }
        }
      }
    }
    if (!foundArray && w.breakdown && typeof w.breakdown === 'object') {
      for (const v of Object.values(w.breakdown)) {
        if (typeof v === 'number') leafMinutes += v;
      }
    }

    const declaredTotal = w.totalMinutes ?? w.plannedMinutes ?? w.estimatedMinutes;
    if (typeof declaredTotal === 'number' && declaredTotal !== leafMinutes && foundArray) {
      fail(gate8, `Week ${weekNum} declared total (${declaredTotal}) !== leaf sum (${leafMinutes})`);
    }
    const effectiveMinutes = foundArray || leafMinutes > 0 ? leafMinutes : Number(declaredTotal ?? 0);
    if (effectiveMinutes > 420) {
      fail(gate8, `Week ${weekNum} exceeds 420 min budget: ${effectiveMinutes} min`);
    }
    if (effectiveMinutes <= 0) {
      fail(gate8, `Week ${weekNum} has <= 0 total minutes: ${effectiveMinutes}`);
    }
    if (reviewMinutes < 25) {
      fail(gate8, `Week ${weekNum} reviewMin (${reviewMinutes}) < 25 min required buffer`);
    }
    if (weekNum === 2 && lessonCount > 7) {
      fail(gate8, `Week 2 lessonCount (${lessonCount}) > 7 (over-compressed)`);
    }
    sumAllWeeks += effectiveMinutes;
    if (typeof weekNum === 'number' && weekNum >= 1 && weekNum <= 12) {
      sumWeeks1To12 += effectiveMinutes;
    }
    weekAudits.push({
      week: weekNum,
      segment: w.segment,
      lessonCount,
      reviewMinutes,
      leafMinutes,
      declaredTotal,
      effectiveMinutes,
      marginRemaining: 420 - effectiveMinutes,
    });
  }

  const proj1Sched = entitySchedule.get('proj-1-image-classifier');
  if (!proj1Sched || proj1Sched.totalMinutes < 240) {
    fail(gate8, `proj-1-image-classifier planned minutes (${proj1Sched?.totalMinutes || 0}) < 240 min`);
  }
  const engMasterySched = entitySchedule.get('assess-eng-mastery');
  if (!engMasterySched || engMasterySched.minWeek > 13) {
    fail(gate8, `assess-eng-mastery scheduled too late (Week ${engMasterySched?.minWeek ?? 'missing'}); expected <= Week 13`);
  }

  if (sumWeeks1To12 > 5040) {
    fail(gate8, `Weeks 1-12 cumulative sum ${sumWeeks1To12} > 5040 min (84h)`);
  }
  if (typeof plan.core12WeekPlannedMinutes === 'number' && plan.core12WeekPlannedMinutes !== sumWeeks1To12) {
    fail(gate8, `Declared core12WeekPlannedMinutes (${plan.core12WeekPlannedMinutes}) !== computed (${sumWeeks1To12})`);
  }
  if (typeof plan.totalPlannedMinutes === 'number' && plan.totalPlannedMinutes !== sumAllWeeks) {
    fail(gate8, `Declared totalPlannedMinutes (${plan.totalPlannedMinutes}) !== computed (${sumAllWeeks})`);
  }
  if (unknownPlanRefs.length > 0) {
    fail(gate8, `WEEKLY_PLAN references unknown graph entities (${unknownPlanRefs.length})`, unknownPlanRefs);
  }

  // Verify 100% of CURRICULUM_GRAPH entities are scheduled and minute totals reconcile
  const unscheduledGraphEntities = [...nodeMap.keys()].filter((id) => !entitySchedule.has(id));
  if (unscheduledGraphEntities.length > 0) {
    fail(gate8, `Graph entities omitted from WEEKLY_PLAN (${unscheduledGraphEntities.length})`, unscheduledGraphEntities);
  }
  const durationMismatches = [];
  for (const [id, sched] of entitySchedule.entries()) {
    const entity = nodeMap.get(id);
    if (entity && sched.totalMinutes !== entity.estMinutes) {
      durationMismatches.push({
        id,
        graphMinutes: entity.estMinutes,
        plannedMinutes: sched.totalMinutes,
      });
    }
  }
  if (durationMismatches.length > 0) {
    fail(gate8, `Duration mismatches between WEEKLY_PLAN and CURRICULUM_GRAPH (${durationMismatches.length})`, durationMismatches);
  }

  // Chronological & intra-week prerequisite ordering
  const chronoViolations = [];
  for (const [id, sched] of entitySchedule.entries()) {
    const node = nodeMap.get(id);
    if (!node) continue;
    for (const prereqId of getPrereqs(node)) {
      const prereqSched = entitySchedule.get(prereqId);
      if (prereqSched && prereqSched.lastOrder > sched.firstOrder) {
        chronoViolations.push({
          node: id,
          nodeFirstOrder: sched.firstOrder,
          prereqId,
          prereqLastOrder: prereqSched.lastOrder,
        });
      }
    }
  }
  if (chronoViolations.length > 0) {
    fail(gate8, `Weekly plan schedules nodes before prerequisites (${chronoViolations.length})`, chronoViolations);
  }

  report.gates[gate8] = {
    status: report.failures.some((f) => f.gate === gate8) ? 'FAIL' : 'PASS',
    totalWeeks: weeks.length,
    maxWeekMinutes: Math.max(...weekAudits.map((x) => x.effectiveMinutes)),
    minWeekMinutes: Math.min(...weekAudits.map((x) => x.effectiveMinutes)),
    sumWeeks1To12,
    sumAllWeeks,
    scheduledGraphEntities: entitySchedule.size,
    unscheduledGraphEntitiesCount: unscheduledGraphEntities.length,
    durationMismatchesCount: durationMismatches.length,
    chronoViolationsCount: chronoViolations.length,
    weekAudits,
  };
}

async function main() {
  await checkM1T1();
  checkM1T2();
  checkM1T3AndT4();
  const catalog = await checkM1T5();
  const careerMatrix = await checkM1T6();

  const hasM16 =
    fs.existsSync(path.join(REPO_ROOT, 'content/curriculum/CURRICULUM_GRAPH.json')) &&
    fs.existsSync(path.join(REPO_ROOT, 'content/curriculum/WEEKLY_PLAN.json'));

  if (SCOPE === 'all' || (SCOPE === 'auto' && hasM16)) {
    checkM1T7AndT8(catalog, careerMatrix);
  } else {
    report.gates['M1-T7'] = { status: 'PENDING_M1_6' };
    report.gates['M1-T8'] = { status: 'PENDING_M1_6' };
  }

  console.log(JSON.stringify(report, null, 2));
  if (report.failures.length > 0) process.exit(1);
}

main();
