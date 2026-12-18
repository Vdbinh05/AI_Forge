import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import path from 'node:path';

const REQUIRED_IMPORT_CHECK = 'import numpy';
const dependencyProbeCache = new Map();

function hasRequiredProjectPackages(executable) {
  const cached = dependencyProbeCache.get(executable);
  if (cached !== undefined) {
    return cached;
  }
  const probe = spawnSync(executable, ['-c', REQUIRED_IMPORT_CHECK], {
    stdio: 'ignore',
    timeout: 5000,
  });
  const ok = probe.status === 0;
  dependencyProbeCache.set(executable, ok);
  return ok;
}

/**
 * Resolves the local project Python interpreter in priority order:
 * 1. Explicit AIFORGE_PYTHON environment variable
 * 2. First project virtualenv (.venv or .venv/stabilization-projects) with required ML stack (numpy)
 * 3. System 'python3' (POSIX/WSL2) or 'python' (Windows) if it has required ML stack
 * 4. First existing project virtualenv fallback, then system 'python3' / 'python'
 */
export function resolvePythonExecutable(rootDir = process.cwd()) {
  if (process.env.AIFORGE_PYTHON && process.env.AIFORGE_PYTHON.trim().length > 0) {
    return process.env.AIFORGE_PYTHON.trim();
  }

  const candidates =
    process.platform === 'win32'
      ? [
          path.join(rootDir, '.venv', 'Scripts', 'python.exe'),
          path.join(rootDir, '.venv', 'stabilization-projects', 'Scripts', 'python.exe'),
        ]
      : [
          path.join(rootDir, '.venv', 'bin', 'python'),
          path.join(rootDir, '.venv', 'bin', 'python3'),
          path.join(rootDir, '.venv', 'stabilization-projects', 'bin', 'python'),
        ];

  const existingCandidates = candidates.filter((candidate) => existsSync(candidate));
  for (const candidate of existingCandidates) {
    if (hasRequiredProjectPackages(candidate)) {
      return candidate;
    }
  }

  if (process.platform !== 'win32') {
    const probe = spawnSync('python3', ['--version'], { stdio: 'ignore' });
    if (probe.status === 0) {
      if (hasRequiredProjectPackages('python3')) {
        return 'python3';
      }
      return existingCandidates[0] ?? 'python3';
    }
  } else if (hasRequiredProjectPackages('python')) {
    return 'python';
  }

  return existingCandidates[0] ?? 'python';
}
