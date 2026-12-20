import { spawn, spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

export const PYTHON_DEPENDENCY_PROFILES = {
  core: ['numpy'],
  data: ['numpy', 'pandas'],
  ml: ['numpy', 'pandas', 'scipy', 'sklearn', 'matplotlib'],
  dl: ['numpy', 'torch', 'torchvision'],
  retrieval: ['numpy', 'faiss'],
  api: ['fastapi', 'pydantic'],
  cuda: ['torch'],
  projects: [
    'numpy',
    'pandas',
    'scipy',
    'sklearn',
    'matplotlib',
    'torch',
    'torchvision',
    'faiss',
    'fastapi',
    'pydantic',
  ],
};

const ALL_PROBED_MODULES = PYTHON_DEPENDENCY_PROFILES.projects;
const capabilityCache = new Map();

export function buildSafePythonEnv(baseEnv = process.env, extraEnv = {}) {
  return {
    ...baseEnv,
    OMP_NUM_THREADS: baseEnv.OMP_NUM_THREADS || '2',
    MKL_NUM_THREADS: baseEnv.MKL_NUM_THREADS || '2',
    PYTHONUTF8: baseEnv.PYTHONUTF8 || '1',
    ...extraEnv,
  };
}

/**
 * Terminates a verified numeric child PID and all of its descendants on Windows/POSIX.
 * Never uses image-name wildcards (`taskkill /IM`).
 */
export function killProcessTreeSync(pid) {
  if (!Number.isInteger(pid) || pid <= 1 || pid === process.pid) {
    return false;
  }
  if (process.platform === 'win32') {
    const res = spawnSync('taskkill.exe', ['/T', '/F', '/PID', String(pid)], {
      stdio: 'ignore',
      windowsHide: true,
      timeout: 5000,
    });
    return res.status === 0;
  }
  try {
    process.kill(-pid, 'SIGKILL');
    return true;
  } catch {
    try {
      process.kill(pid, 'SIGKILL');
      return true;
    } catch {
      return false;
    }
  }
}

/**
 * Asynchronous subprocess runner that reaps the entire child process tree on timeout
 * BEFORE the parent handle is closed (preventing orphan grandchild python.exe leaks on Windows).
 */
export function runSubprocessWithTreeTimeout(executable, args = [], options = {}) {
  const {
    cwd = process.cwd(),
    env = buildSafePythonEnv(),
    timeoutMs = 120_000,
  } = options;

  return new Promise((resolve) => {
    const child = spawn(executable, args, {
      cwd,
      env,
      stdio: ['ignore', 'pipe', 'pipe'],
      windowsHide: true,
      detached: process.platform !== 'win32',
    });

    const childPid = child.pid ?? -1;
    const stdoutChunks = [];
    const stderrChunks = [];
    let timedOut = false;
    let treeKilled = false;
    let settled = false;

    const timer =
      timeoutMs > 0
        ? setTimeout(() => {
            timedOut = true;
            if (childPid > 1) {
              treeKilled = killProcessTreeSync(childPid);
            }
          }, timeoutMs)
        : null;

    child.stdout?.on('data', (chunk) => stdoutChunks.push(Buffer.from(chunk)));
    child.stderr?.on('data', (chunk) => stderrChunks.push(Buffer.from(chunk)));

    const finish = (status, signal, err) => {
      if (settled) return;
      settled = true;
      if (timer) clearTimeout(timer);
      resolve({
        pid: childPid,
        status: timedOut ? null : status,
        signal: signal ?? null,
        timedOut,
        treeKilled,
        stdout: Buffer.concat(stdoutChunks).toString('utf8'),
        stderr: Buffer.concat(stderrChunks).toString('utf8'),
        error: timedOut
          ? new Error(`Process timed out after ${timeoutMs}ms (PID ${childPid}, treeKilled=${treeKilled})`)
          : err ?? undefined,
      });
    };

    child.on('error', (err) => finish(null, null, err));
    child.on('close', (code, signal) => finish(code, signal, null));
  });
}

const SYNC_TREE_SUPERVISOR_CODE = `
const { spawn, spawnSync } = require('node:child_process');
const payload = JSON.parse(Buffer.from(process.env.AIFORGE_SUPERVISOR_PAYLOAD, 'base64').toString('utf8'));
const child = spawn(payload.executable, payload.args, {
  cwd: payload.cwd,
  env: payload.env,
  stdio: ['ignore', 'pipe', 'pipe'],
  windowsHide: true,
  detached: process.platform !== 'win32',
});
const pid = child.pid || -1;
const out = [];
const err = [];
let timedOut = false;
let treeKilled = false;
const timer = payload.timeoutMs > 0 ? setTimeout(() => {
  timedOut = true;
  if (Number.isInteger(pid) && pid > 1) {
    if (process.platform === 'win32') {
      const tk = spawnSync('taskkill.exe', ['/T', '/F', '/PID', String(pid)], { stdio: 'ignore', windowsHide: true });
      treeKilled = tk.status === 0;
    } else {
      try { process.kill(-pid, 'SIGKILL'); treeKilled = true; } catch { try { process.kill(pid, 'SIGKILL'); treeKilled = true; } catch {} }
    }
  }
}, payload.timeoutMs) : null;
child.stdout.on('data', (c) => out.push(Buffer.from(c)));
child.stderr.on('data', (c) => err.push(Buffer.from(c)));
function done(code, signal, spawnErr) {
  if (timer) clearTimeout(timer);
  const res = {
    pid,
    status: timedOut ? null : code,
    signal: signal || null,
    timedOut,
    treeKilled,
    stdoutB64: Buffer.concat(out).toString('base64'),
    stderrB64: Buffer.concat(err).toString('base64'),
    errorMessage: timedOut ? ('ETIMEDOUT after ' + payload.timeoutMs + 'ms (treeKilled=' + treeKilled + ')') : (spawnErr ? String(spawnErr.message || spawnErr) : null),
  };
  process.stdout.write(JSON.stringify(res));
  process.exit(0);
}
child.on('error', (e) => done(null, null, e));
child.on('close', (code, sig) => done(code, sig, null));
`;

/**
 * Synchronous drop-in replacement for spawnSync(..., { timeout }) that kills the
 * full Windows child tree via taskkill.exe /T /F /PID while the child PID is still live.
 */
export function spawnSyncWithTreeTimeout(executable, args = [], options = {}) {
  const {
    cwd = process.cwd(),
    env = buildSafePythonEnv(),
    timeout = 120_000,
  } = options;

  const cleanChildEnv = { ...env };
  delete cleanChildEnv.AIFORGE_SUPERVISOR_PAYLOAD;

  const payloadB64 = Buffer.from(
    JSON.stringify({
      executable,
      args,
      cwd,
      env: cleanChildEnv,
      timeoutMs: timeout,
    }),
    'utf8',
  ).toString('base64');

  const sup = spawnSync(process.execPath, ['-e', SYNC_TREE_SUPERVISOR_CODE], {
    cwd,
    env: { ...process.env, AIFORGE_SUPERVISOR_PAYLOAD: payloadB64 },
    encoding: 'utf8',
    windowsHide: true,
    maxBuffer: 32 * 1024 * 1024,
    timeout: timeout + 10_000,
  });

  if (sup.status === 0 && sup.stdout) {
    try {
      const parsed = JSON.parse(sup.stdout);
      return {
        pid: parsed.pid,
        status: parsed.status,
        signal: parsed.signal,
        timedOut: parsed.timedOut,
        treeKilled: parsed.treeKilled,
        stdout: Buffer.from(parsed.stdoutB64 ?? '', 'base64').toString('utf8'),
        stderr: Buffer.from(parsed.stderrB64 ?? '', 'base64').toString('utf8'),
        error: parsed.errorMessage ? new Error(parsed.errorMessage) : undefined,
      };
    } catch {
      // Fall through to raw supervisor error below
    }
  }

  return {
    pid: sup.pid ?? -1,
    status: sup.status,
    signal: sup.signal,
    timedOut: Boolean(sup.error && String(sup.error.message).includes('ETIMEDOUT')),
    treeKilled: false,
    stdout: sup.stdout ?? '',
    stderr: sup.stderr ?? '',
    error: sup.error,
  };
}

function buildCapabilityProbePy(checkCuda = false) {
  return [
    'import importlib.metadata as _md, importlib.util, json, sys',
    `mods = ${JSON.stringify(ALL_PROBED_MODULES)}`,
    'pkg_map = {"sklearn": "scikit-learn", "faiss": "faiss-cpu"}',
    'present = {}',
    'missing = []',
    'for m in mods:',
    '    spec = importlib.util.find_spec(m)',
    '    if spec is None:',
    '        missing.append(m)',
    '    else:',
    '        dist = pkg_map.get(m, m)',
    '        try:',
    '            present[m] = _md.version(dist)',
    '        except Exception:',
    '            present[m] = "installed"',
    'cuda = False',
    'cuda_ver = None',
    ...(checkCuda
      ? [
          'if "torch" in present:',
          '    try:',
          '        import torch',
          '        cuda = bool(torch.cuda.is_available())',
          '        cuda_ver = getattr(torch.version, "cuda", None)',
          '    except Exception:',
          '        pass',
        ]
      : []),
    'print(json.dumps({"pythonVersion": sys.version.split()[0], "executable": sys.executable, "present": present, "missing": missing, "cudaAvailable": cuda, "torchCudaVersion": cuda_ver}))',
  ].join('\n');
}

export function probePythonCapabilities(executable, options = {}) {
  const checkCuda = Boolean(options?.checkCuda);
  const cacheKey = `${executable}::cuda=${checkCuda ? '1' : '0'}`;
  const cached = capabilityCache.get(cacheKey);
  if (cached !== undefined) {
    return cached;
  }
  const probe = spawnSyncWithTreeTimeout(executable, ['-c', buildCapabilityProbePy(checkCuda)], {
    env: buildSafePythonEnv(),
    timeout: checkCuda ? 30_000 : 10_000,
  });
  let info = {
    ok: false,
    requestedExecutable: executable,
    resolvedExecutable: executable,
    pythonVersion: null,
    present: {},
    missing: [...ALL_PROBED_MODULES],
    cudaAvailable: false,
    torchCudaVersion: null,
  };
  if (probe.status === 0 && probe.stdout) {
    try {
      const parsed = JSON.parse(probe.stdout.trim());
      info = {
        ok: true,
        requestedExecutable: executable,
        resolvedExecutable: parsed.executable || executable,
        pythonVersion: parsed.pythonVersion || null,
        present: parsed.present || {},
        missing: parsed.missing || [],
        cudaAvailable: Boolean(parsed.cudaAvailable),
        torchCudaVersion: parsed.torchCudaVersion ?? null,
      };
    } catch {
      // keep default failed probe
    }
  }
  capabilityCache.set(cacheKey, info);
  return info;
}

export function listCandidateInterpreters(rootDir = process.cwd()) {
  const venvCandidates =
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
  const entries = [];
  for (const candidate of venvCandidates) {
    if (existsSync(candidate)) {
      entries.push({ executable: candidate, isProjectVenv: true });
    }
  }
  entries.push({
    executable: process.platform === 'win32' ? 'python' : 'python3',
    isProjectVenv: false,
  });
  return entries;
}

/**
 * Resolves the local project Python interpreter using multi-package profile probing:
 * 1. Explicit AIFORGE_PYTHON environment variable
 * 2. Project virtualenv (.venv or .venv/stabilization-projects) satisfying 100% of the profile
 *    (defaults to 'projects' = full 10-package scientific/DL/FAISS/FastAPI stack, tie-broken by total package coverage)
 * 3. Highest-coverage interpreter satisfying the requested profile (preferring project venv over global Python)
 * 4. Highest-coverage available interpreter fallback
 */
export function resolvePythonExecutable(rootDir = process.cwd(), options = {}) {
  if (process.env.AIFORGE_PYTHON && process.env.AIFORGE_PYTHON.trim().length > 0) {
    return process.env.AIFORGE_PYTHON.trim();
  }

  const profileName =
    typeof options === 'string' ? options : (options?.profile ?? 'projects');
  const requiredMods =
    PYTHON_DEPENDENCY_PROFILES[profileName] ?? PYTHON_DEPENDENCY_PROFILES.projects;

  const checkCuda = profileName === 'cuda';
  const evaluated = listCandidateInterpreters(rootDir).map((entry, orderIdx) => {
    const cap = probePythonCapabilities(entry.executable, { checkCuda });
    const matchedRequired = requiredMods.filter((m) => Object.hasOwn(cap.present, m)).length;
    const totalPresent = Object.keys(cap.present).length;
    const satisfiesProfile = cap.ok && matchedRequired === requiredMods.length;
    return {
      ...entry,
      orderIdx,
      cap,
      matchedRequired,
      totalPresent,
      satisfiesProfile,
    };
  });

  const working = evaluated.filter((e) => e.cap.ok);
  if (working.length === 0) {
    const firstVenv = evaluated.find((e) => e.isProjectVenv);
    return firstVenv?.executable ?? (process.platform === 'win32' ? 'python' : 'python3');
  }

  working.sort((a, b) => {
    if (a.satisfiesProfile !== b.satisfiesProfile) return a.satisfiesProfile ? -1 : 1;
    if (a.satisfiesProfile && b.satisfiesProfile && a.isProjectVenv !== b.isProjectVenv) {
      return a.isProjectVenv ? -1 : 1;
    }
    if (a.matchedRequired !== b.matchedRequired) return b.matchedRequired - a.matchedRequired;
    if (a.totalPresent !== b.totalPresent) return b.totalPresent - a.totalPresent;
    if (a.isProjectVenv !== b.isProjectVenv) return a.isProjectVenv ? -1 : 1;
    return a.orderIdx - b.orderIdx;
  });

  return working[0].executable;
}

const isCli =
  typeof process.argv[1] === 'string' &&
  pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url;

if (isCli) {
  const rawArgs = process.argv.slice(2);
  const sepIdx = rawArgs.indexOf('--');
  const ownArgs = sepIdx === -1 ? rawArgs : rawArgs.slice(0, sepIdx);
  const pyArgs = sepIdx === -1 ? [] : rawArgs.slice(sepIdx + 1);

  const profIdx = ownArgs.indexOf('--profile');
  const profile = profIdx !== -1 && ownArgs[profIdx + 1] ? ownArgs[profIdx + 1] : 'projects';
  const timeoutIdx = ownArgs.indexOf('--timeout-ms');
  const timeout =
    timeoutIdx !== -1 && ownArgs[timeoutIdx + 1] ? Number(ownArgs[timeoutIdx + 1]) : 120_000;
  const rootIdx = ownArgs.indexOf('--root');
  const rootDir = rootIdx !== -1 && ownArgs[rootIdx + 1] ? path.resolve(ownArgs[rootIdx + 1]) : process.cwd();

  if (ownArgs.includes('--doctor')) {
    const selected = resolvePythonExecutable(rootDir, { profile });
    const candidates = listCandidateInterpreters(rootDir).map((c) => ({
      ...c,
      capabilities: probePythonCapabilities(c.executable, { checkCuda: true }),
    }));
    console.log(JSON.stringify({ rootDir, profile, selectedInterpreter: selected, candidates }, null, 2));
    process.exit(0);
  }

  const pyExe = resolvePythonExecutable(rootDir, { profile });
  if (ownArgs.includes('--print') || pyArgs.length === 0) {
    console.log(pyExe);
    process.exit(0);
  }

  const res = spawnSyncWithTreeTimeout(pyExe, pyArgs, {
    cwd: process.cwd(),
    env: buildSafePythonEnv(),
    timeout,
  });
  if (res.stdout) process.stdout.write(res.stdout);
  if (res.stderr) process.stderr.write(res.stderr);
  if (res.error && res.timedOut) {
    console.error(`[resolve-python] ${res.error.message}`);
  }
  process.exit(res.status ?? 1);
}
