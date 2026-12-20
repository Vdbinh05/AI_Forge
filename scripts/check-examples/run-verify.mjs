#!/usr/bin/env node
import path from 'node:path';
import {
  buildSafePythonEnv,
  resolvePythonExecutable,
  spawnSyncWithTreeTimeout,
} from '../resolve-python.mjs';

const rootDir = process.cwd();
const pythonExe = resolvePythonExecutable(rootDir);
const scriptPath = path.join(rootDir, 'scripts', 'check-examples', 'verify.py');
const forwardArgs = process.argv.slice(2).filter((arg) => arg !== '--');
const timeoutMs = Number(process.env.AIFORGE_VERIFY_EXAMPLES_TIMEOUT_MS ?? 300_000);

const res = spawnSyncWithTreeTimeout(pythonExe, ['-X', 'utf8', scriptPath, ...forwardArgs], {
  cwd: rootDir,
  env: buildSafePythonEnv({ AIFORGE_RESOLVED_VENV: '1' }),
  timeout: timeoutMs,
});

if (res.stdout) process.stdout.write(res.stdout);
if (res.stderr) process.stderr.write(res.stderr);

if (res.timedOut) {
  console.error(`verify:examples timed out after ${timeoutMs}ms (process tree terminated cleanly).`);
  process.exit(124);
}

process.exit(res.status ?? 1);
