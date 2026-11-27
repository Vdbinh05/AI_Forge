import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const MAX_CHUNK_BYTES = 500 * 1024;
const IS_WIN = process.platform === 'win32';

function runNpmScript(scriptName) {
  const start = Date.now();
  const res = IS_WIN
    ? spawnSync('cmd.exe', ['/d', '/s', '/c', 'npm.cmd', 'run', scriptName], {
        cwd: ROOT,
        stdio: 'inherit',
      })
    : spawnSync('npm', ['run', scriptName], {
        cwd: ROOT,
        stdio: 'inherit',
      });

  return {
    status: res.status ?? 1,
    durationSec: ((Date.now() - start) / 1000).toFixed(1),
  };
}

function parseUnittestOutput(text) {
  const ranMatch = text.match(/Ran\s+(\d+)\s+tests?/i);
  const skipMatch = text.match(/skipped=(\d+)/i);
  return {
    ran: ranMatch ? Number(ranMatch[1]) : 0,
    skipped: skipMatch ? Number(skipMatch[1]) : 0,
  };
}

function runPythonProjectsCheck() {
  const start = Date.now();
  const projectsDir = path.join(ROOT, 'projects');
  const projectDirs = readdirSync(projectsDir, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name)
    .sort();

  const results = [];
  let refPassedCount = 0;
  let starterFailedCount = 0;
  let totalRefTests = 0;
  let totalRefSkipped = 0;

  for (const dirName of projectDirs) {
    const projPath = path.join(projectsDir, dirName);
    const sharedTestsDir = path.join(projPath, 'tests');
    const splitRefTestsDir = path.join(projPath, 'reference', 'tests');
    const splitStarterTestsDir = path.join(projPath, 'starter', 'tests');

    let refCmd;
    let starterCmd;

    if (existsSync(sharedTestsDir)) {
      refCmd = {
        cwd: projPath,
        env: { ...process.env, AIFORGE_TARGET: 'reference', PYTHONPATH: '' },
      };
      starterCmd = {
        cwd: projPath,
        env: { ...process.env, AIFORGE_TARGET: 'starter', PYTHONPATH: '' },
      };
    } else if (existsSync(splitRefTestsDir) && existsSync(splitStarterTestsDir)) {
      refCmd = {
        cwd: path.join(projPath, 'reference'),
        env: { ...process.env, PYTHONPATH: '' },
      };
      starterCmd = {
        cwd: path.join(projPath, 'starter'),
        env: { ...process.env, PYTHONPATH: '' },
      };
    } else {
      console.error(`Missing tests directory structure in projects/${dirName}`);
      results.push({ name: dirName, ok: false, note: 'missing tests' });
      continue;
    }

    const hasTestsPkgInit = existsSync(path.join(refCmd.cwd, 'tests', '__init__.py'));
    const discoverArgs = hasTestsPkgInit
      ? ['-m', 'unittest', 'discover', '-s', 'tests', '-t', '.']
      : ['-m', 'unittest', 'discover', '-s', 'tests'];

    const refRes = spawnSync('python', discoverArgs, {
      cwd: refCmd.cwd,
      env: refCmd.env,
      encoding: 'utf8',
    });
    const refCombined = `${refRes.stdout ?? ''}\n${refRes.stderr ?? ''}`;
    const refCounts = parseUnittestOutput(refCombined);
    totalRefTests += refCounts.ran;
    totalRefSkipped += refCounts.skipped;

    const starterRes = spawnSync('python', discoverArgs, {
      cwd: starterCmd.cwd,
      env: starterCmd.env,
      encoding: 'utf8',
    });

    const refOk = refRes.status === 0 && refCounts.ran > 0;
    const starterFailedAsExpected = starterRes.status !== 0;

    if (refOk) refPassedCount += 1;
    if (starterFailedAsExpected) starterFailedCount += 1;

    const projectOk = refOk && starterFailedAsExpected;
    const skipNote = refCounts.skipped > 0 ? `, skipped=${refCounts.skipped}` : '';
    console.log(
      `  [project] ${dirName}: reference=${refOk ? 'PASS' : 'FAIL'} (${refCounts.ran} tests${skipNote}), starter=${starterFailedAsExpected ? 'FAIL (expected)' : 'UNEXPECTED PASS'}`,
    );
    if (!projectOk) {
      console.error(refCombined.trim());
    }
    results.push({ name: dirName, ok: projectOk });
  }

  const allOk =
    projectDirs.length > 0 &&
    refPassedCount === projectDirs.length &&
    starterFailedCount === projectDirs.length;

  return {
    status: allOk ? 0 : 1,
    durationSec: ((Date.now() - start) / 1000).toFixed(1),
    summary: `${refPassedCount}/${projectDirs.length} reference pass (${totalRefTests} tests, ${totalRefSkipped} optional skips), ${starterFailedCount}/${projectDirs.length} starter fail`,
  };
}

function measureMaxStaticChunkKb() {
  const chunksRoot = path.join(ROOT, '.next', 'static', 'chunks');
  if (!existsSync(chunksRoot)) {
    return { ok: false, maxBytes: 0, file: 'missing .next/static/chunks' };
  }

  let maxBytes = 0;
  let maxFile = '';
  const stack = [chunksRoot];
  while (stack.length > 0) {
    const dir = stack.pop();
    if (!dir) continue;
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const fullPath = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        stack.push(fullPath);
      } else if (entry.isFile() && entry.name.endsWith('.js')) {
        const size = statSync(fullPath).size;
        if (size > maxBytes) {
          maxBytes = size;
          maxFile = path.relative(chunksRoot, fullPath);
        }
      }
    }
  }

  return {
    ok: maxBytes > 0 && maxBytes < MAX_CHUNK_BYTES,
    maxBytes,
    maxKb: (maxBytes / 1024).toFixed(1),
    file: maxFile,
  };
}

const summary = [];

const preBuildNpmSteps = ['typecheck', 'lint', 'validate:content', 'verify:examples'];
for (const step of preBuildNpmSteps) {
  console.log(`\n=== Running ${step} ===`);
  const res = runNpmScript(step);
  summary.push({ name: step, status: res.status, detail: `${res.durationSec}s` });
}

console.log('\n=== Running verify:projects (9 Python projects starter-fail / reference-pass) ===');
const projectsRes = runPythonProjectsCheck();
summary.push({
  name: 'verify:projects',
  status: projectsRes.status,
  detail: `${projectsRes.summary}, ${projectsRes.durationSec}s`,
});

console.log('\n=== Running test:unit ===');
const unitRes = runNpmScript('test:unit');
summary.push({ name: 'test:unit', status: unitRes.status, detail: `${unitRes.durationSec}s` });

console.log('\n=== Running build ===');
const buildRes = runNpmScript('build');
let chunkInfo = { ok: false, maxBytes: 0, maxKb: '0.0', file: 'n/a' };
let buildStepStatus = buildRes.status;
if (buildRes.status === 0) {
  chunkInfo = measureMaxStaticChunkKb();
  if (!chunkInfo.ok) {
    buildStepStatus = 1;
    console.error(
      `Static chunk budget exceeded or missing: ${chunkInfo.file} (${chunkInfo.maxKb} KB >= 500 KB)`,
    );
  }
}
summary.push({
  name: 'build',
  status: buildStepStatus,
  detail:
    buildRes.status === 0
      ? `max static chunk ${chunkInfo.maxKb} KB < 500 KB (${chunkInfo.file}), ${buildRes.durationSec}s`
      : `exit ${buildRes.status}, ${buildRes.durationSec}s`,
});

if (buildRes.status === 0) {
  console.log('\n=== Running test:e2e ===');
  const e2eRes = runNpmScript('test:e2e');
  summary.push({ name: 'test:e2e', status: e2eRes.status, detail: `${e2eRes.durationSec}s` });
} else {
  summary.push({ name: 'test:e2e', status: 1, detail: 'skipped because build failed' });
}

console.log('\n=== AI Forge V2 Consolidated Verification Summary ===');
let anyFailed = false;
for (const row of summary) {
  const badge = row.status === 0 ? 'PASS' : 'FAIL';
  if (row.status !== 0) anyFailed = true;
  console.log(`- ${row.name.padEnd(18, ' ')} : ${badge} (exit ${row.status}) — ${row.detail}`);
}

if (anyFailed) {
  console.error('\nVerification FAILED: see step failures above.');
  process.exit(1);
}

console.log('\nAll verification checks passed!');
