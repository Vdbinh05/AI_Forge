#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { resolvePythonExecutable } from '../resolve-python.mjs';

const rootDir = process.cwd();
const pythonExe = resolvePythonExecutable(rootDir);
const scriptPath = path.join(rootDir, 'scripts', 'check-examples', 'verify.py');
const forwardArgs = process.argv.slice(2).filter((arg) => arg !== '--');

const res = spawnSync(pythonExe, ['-X', 'utf8', scriptPath, ...forwardArgs], {
  cwd: rootDir,
  env: { ...process.env, AIFORGE_RESOLVED_VENV: '1' },
  stdio: 'inherit',
});

process.exit(res.status ?? 1);
