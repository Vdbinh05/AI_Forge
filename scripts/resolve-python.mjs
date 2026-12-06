import { existsSync } from 'node:fs';
import path from 'node:path';

/**
 * Resolves the local project Python interpreter in priority order:
 * 1. Explicit AIFORGE_PYTHON environment variable
 * 2. .venv (root workspace virtualenv with numpy, pandas, sklearn, torch, faiss, fastapi)
 * 3. .venv/stabilization-projects (legacy fallback)
 * 4. System 'python' fallback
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
          path.join(rootDir, '.venv', 'stabilization-projects', 'bin', 'python'),
        ];

  for (const candidate of candidates) {
    if (existsSync(candidate)) {
      return candidate;
    }
  }

  return 'python';
}
