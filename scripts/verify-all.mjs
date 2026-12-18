import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { runPythonProjectsCheck } from './verify-projects/verify.mjs';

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

console.log('\n=== Running verify:projects (10 Python projects starter-fail / reference-pass) ===');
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
