import { createHash, createHmac } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import {
  buildSafePythonEnv,
  resolvePythonExecutable,
  spawnSyncWithTreeTimeout,
} from '../resolve-python.mjs';

const LOCAL_RECEIPT_HMAC_KEY = 'AIFORGE_V2_LOCAL_VERIFY_SECRET_V1';

export const PROJECT_ID_TO_DIR = {
  'mini-p01-cli-tracker': 'mini-01-cli-tracker',
  'mini-p02-data-cleaner': 'mini-02-data-cleaner',
  'mini-p03-linalg-numpy-engine': 'mini-03-linalg-numpy-engine',
  'mini-p04-sklearn-exp': 'mini-04-sklearn-exp',
  'mini-p05-pytorch-loop': 'mini-05-pytorch-loop',
  'proj-1-image-classifier': 'project-1-image-classifier',
  'proj-2-visual-search': 'project-2-visual-search',
  'proj-3-rag-system': 'project-3-rag-system',
  'proj-4-da-ecommerce': 'project-4-da-ecommerce',
  'proj-research-ext': 'research-extension',
};

export const PROJECT_DIR_TO_ID = Object.fromEntries(
  Object.entries(PROJECT_ID_TO_DIR).map(([canonicalId, dirName]) => [dirName, canonicalId]),
);

function loadProjectVerificationMetadata(rootDir, overrideMetaFile = null) {
  const hashFile =
    overrideMetaFile ??
    path.join(rootDir, 'src', 'lib', 'code-runner', 'projectStarterHashes.json');
  if (!existsSync(hashFile)) {
    return { starter: {}, expectedTests: {}, maxAllowedSkips: 0 };
  }
  try {
    const parsed = JSON.parse(readFileSync(hashFile, 'utf8'));
    return {
      starter: parsed?.starter ?? {},
      expectedTests: parsed?.expectedTests ?? {},
      maxAllowedSkips:
        typeof parsed?.maxAllowedSkips === 'number' ? parsed.maxAllowedSkips : 0,
    };
  } catch {
    return { starter: {}, expectedTests: {}, maxAllowedSkips: 0 };
  }
}

export function resolveProjectLocation(rootDir, rawIdOrDir) {
  const trimmed = String(rawIdOrDir ?? '').trim();
  if (Object.hasOwn(PROJECT_ID_TO_DIR, trimmed)) {
    const dirName = PROJECT_ID_TO_DIR[trimmed];
    return {
      canonicalProjectId: trimmed,
      dirName,
      projPath: path.join(rootDir, 'projects', dirName),
    };
  }
  if (Object.hasOwn(PROJECT_DIR_TO_ID, trimmed)) {
    const canonicalProjectId = PROJECT_DIR_TO_ID[trimmed];
    return {
      canonicalProjectId,
      dirName: trimmed,
      projPath: path.join(rootDir, 'projects', trimmed),
    };
  }
  return {
    canonicalProjectId: trimmed,
    dirName: trimmed,
    projPath: path.join(rootDir, 'projects', trimmed),
  };
}

export function parseUnittestOutput(text) {
  const ranMatch = text.match(/Ran\s+(\d+)\s+tests?/i);
  const skipMatch = text.match(/skipped=(\d+)/i);
  return {
    ran: ranMatch ? Number(ranMatch[1]) : 0,
    skipped: skipMatch ? Number(skipMatch[1]) : 0,
  };
}

export function collectPyFilesDigestSource(dirPath) {
  const entries = [];
  function walk(curDir) {
    if (!existsSync(curDir)) return;
    for (const item of readdirSync(curDir, { withFileTypes: true }).sort((a, b) =>
      a.name.localeCompare(b.name),
    )) {
      if (item.name === '__pycache__' || item.name.startsWith('.')) continue;
      const full = path.join(curDir, item.name);
      if (item.isDirectory()) {
        walk(full);
      } else if (item.isFile() && item.name.endsWith('.py')) {
        const rel = path.relative(dirPath, full).replace(/\\/g, '/');
        const content = readFileSync(full, 'utf8').replace(/\r\n?/g, '\n').trim();
        entries.push(`${rel}::${content}`);
      }
    }
  }
  if (existsSync(dirPath) && statSync(dirPath).isDirectory()) {
    walk(dirPath);
  }
  return entries.join('\n---\n');
}

function isInsideDirectory(childPath, parentPath) {
  const rel = path.relative(path.resolve(parentPath), path.resolve(childPath));
  return rel === '' || (!rel.startsWith('..') && !path.isAbsolute(rel));
}

export function runSingleProjectReceiptVerify(
  rootDir,
  projectId,
  targetVariant = 'starter',
  workspaceDir = null,
  overrideMetaFile = null,
) {
  const { canonicalProjectId, dirName, projPath } = resolveProjectLocation(rootDir, projectId);
  if (!existsSync(projPath)) {
    console.error(`Unknown project ID or directory: ${projectId} (resolved: projects/${dirName})`);
    return 1;
  }

  const sharedTestsDir = path.join(projPath, 'tests');
  const repoRefDir = path.join(projPath, 'reference');
  const pythonExe = resolvePythonExecutable(rootDir, { profile: 'projects' });
  const meta = loadProjectVerificationMetadata(rootDir, overrideMetaFile);
  const expectedMinTests = meta.expectedTests[canonicalProjectId] ?? 1;

  // V3-ACAD-009: --target reference is strictly for CI verification ONLY and NEVER emits a learner receipt.
  if (!workspaceDir && targetVariant === 'reference') {
    if (!existsSync(repoRefDir)) {
      console.error(`Reference directory not found: projects/${dirName}/reference`);
      return 1;
    }
    const runCwd = existsSync(sharedTestsDir) ? projPath : repoRefDir;
    const runEnv = existsSync(sharedTestsDir)
      ? buildSafePythonEnv(process.env, { AIFORGE_TARGET: 'reference', PYTHONPATH: '' })
      : buildSafePythonEnv(process.env, { PYTHONPATH: '' });
    const hasTestsPkgInit = existsSync(path.join(runCwd, 'tests', '__init__.py'));
    const discoverArgs = hasTestsPkgInit
      ? ['-m', 'unittest', 'discover', '-s', 'tests', '-t', '.']
      : ['-m', 'unittest', 'discover', '-s', 'tests'];
    const res = spawnSyncWithTreeTimeout(pythonExe, discoverArgs, {
      cwd: runCwd,
      env: runEnv,
      timeout: 120_000,
    });
    const combined = `${res.stdout ?? ''}\n${res.stderr ?? ''}`;
    const counts = parseUnittestOutput(combined);
    if (res.status !== 0 || counts.skipped > meta.maxAllowedSkips || counts.ran < expectedMinTests) {
      console.error(`Project ${canonicalProjectId} reference CI check FAILED:`);
      console.error(res.error?.message || combined.trim());
      return 2;
    }
    console.error(
      `[CI-ONLY] Dự án ${canonicalProjectId} (reference) đạt ${counts.ran} kiểm thử (0 skipped), nhưng hệ thống CHẶN phát hành biên lai AIFORGE-PROJECT-RECEIPT-V1 từ thư mục lời giải mẫu reference/ (V3-ACAD-009). Hãy tự hoàn thiện mã trong starter/ hoặc truyền --workspace-dir <thư-mục-bài-làm> bên ngoài.`,
    );
    return 3;
  }

  if (!workspaceDir && targetVariant !== 'starter') {
    console.error(
      `Target không hợp lệ "${targetVariant}". Chỉ cấp biên lai học viên trên --target starter (mặc định) hoặc --workspace-dir <path>.`,
    );
    return 1;
  }

  const candidateDir = workspaceDir
    ? path.resolve(rootDir, workspaceDir)
    : path.join(projPath, 'starter');

  if (!existsSync(candidateDir) || !statSync(candidateDir).isDirectory()) {
    console.error(`Không tìm thấy thư mục bài làm dự án: ${candidateDir}`);
    return 1;
  }

  if (isInsideDirectory(candidateDir, repoRefDir)) {
    console.error(
      `[V3-ACAD-009] Từ chối cấp biên lai: --workspace-dir không được trỏ vào thư mục lời giải mẫu projects/${dirName}/reference.`,
    );
    return 3;
  }

  const digestSource = collectPyFilesDigestSource(candidateDir).replace(/\r\n?/g, '\n').trim();
  if (!digestSource) {
    console.error(`Không tìm thấy tệp mã nguồn Python (.py) nào trong: ${candidateDir}`);
    return 1;
  }
  const filesSha256Prefix = createHash('sha256').update(digestSource, 'utf8').digest('hex').slice(0, 16);
  if (meta.starter[canonicalProjectId] === filesSha256Prefix) {
    console.error(
      `[V3-ACAD-009] Từ chối cấp biên lai: mã nguồn trong "${candidateDir}" trùng khớp nguyên bản với khung starter/ chưa hoàn thiện (${filesSha256Prefix}). Hãy tự cài đặt các mục TODO trước khi xác nhận.`,
    );
    return 4;
  }

  let res;
  if (existsSync(sharedTestsDir)) {
    const hasTestsPkgInit = existsSync(path.join(projPath, 'tests', '__init__.py'));
    const discoverArgs = hasTestsPkgInit
      ? ['-m', 'unittest', 'discover', '-s', 'tests', '-t', '.']
      : ['-m', 'unittest', 'discover', '-s', 'tests'];
    const runEnv = workspaceDir
      ? buildSafePythonEnv(process.env, {
          AIFORGE_TARGET: 'workspace',
          AIFORGE_WORKSPACE_DIR: candidateDir,
          PYTHONPATH: candidateDir,
        })
      : buildSafePythonEnv(process.env, {
          AIFORGE_TARGET: 'starter',
          AIFORGE_WORKSPACE_DIR: candidateDir,
          PYTHONPATH: '',
        });
    res = spawnSyncWithTreeTimeout(pythonExe, discoverArgs, {
      cwd: projPath,
      env: runEnv,
      timeout: 120_000,
    });
  } else {
    // Always discover against canonical reference/tests (fallback starter/tests) so deleting or editing starter/tests cannot spoof a receipt.
    const canonicalTestsDir = existsSync(path.join(repoRefDir, 'tests'))
      ? path.join(repoRefDir, 'tests')
      : path.join(projPath, 'starter', 'tests');
    const runnerArgs = [
      '-c',
      [
        'import os, sys, unittest',
        'sys.path.insert(0, os.environ["AIFORGE_WORKSPACE_DIR"])',
        'suite = unittest.defaultTestLoader.discover(start_dir=os.environ["AIFORGE_TESTS_DIR"], pattern="test*.py")',
        'result = unittest.TextTestRunner(verbosity=1).run(suite)',
        'sys.exit(0 if result.wasSuccessful() else 1)',
      ].join('; '),
    ];
    const runEnv = buildSafePythonEnv(process.env, {
      AIFORGE_WORKSPACE_DIR: candidateDir,
      AIFORGE_TESTS_DIR: canonicalTestsDir,
      PYTHONPATH: candidateDir,
    });
    res = spawnSyncWithTreeTimeout(pythonExe, runnerArgs, {
      cwd: candidateDir,
      env: runEnv,
      timeout: 120_000,
    });
  }

  const combined = `${res.stdout ?? ''}\n${res.stderr ?? ''}`;
  const counts = parseUnittestOutput(combined);
  if (res.status !== 0 || counts.skipped > meta.maxAllowedSkips || counts.ran < expectedMinTests) {
    console.error(
      `Project ${canonicalProjectId} (projects/${dirName}, ${workspaceDir ? 'workspace' : targetVariant}) verification FAILED (ran=${counts.ran}, expected>=${expectedMinTests}, skipped=${counts.skipped}):`,
    );
    console.error(res.error?.message || combined.trim());
    return 2;
  }

  const payload = `aiforge-project-receipt-v1|${canonicalProjectId}|${filesSha256Prefix}|${counts.ran}|${counts.skipped}`;
  const sig = createHmac('sha256', LOCAL_RECEIPT_HMAC_KEY)
    .update(payload, 'utf8')
    .digest('hex')
    .slice(0, 24);
  const receipt = `AIFORGE-PROJECT-RECEIPT-V1:${canonicalProjectId}:${filesSha256Prefix}:${counts.ran}:${counts.skipped}:${sig}`;

  console.log(
    `Project ${canonicalProjectId} (projects/${dirName}, ${workspaceDir ? 'workspace' : targetVariant}) PASSED (${counts.ran} tests, ${counts.skipped} skipped).`,
  );
  console.log('Receipt (paste into Project Studio):');
  console.log(receipt);
  return 0;
}

export function runPythonProjectsCheck(rootDir = process.cwd(), overrideMetaFile = null) {
  const start = Date.now();
  const projectsDir = path.join(rootDir, 'projects');
  const projectDirs = readdirSync(projectsDir, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name)
    .sort();

  const pythonExe = resolvePythonExecutable(rootDir, { profile: 'projects' });
  const meta = loadProjectVerificationMetadata(rootDir, overrideMetaFile);
  const results = [];
  let refPassedCount = 0;
  let starterFailedCount = 0;
  let totalRefTests = 0;
  let totalRefSkipped = 0;

  for (const dirName of projectDirs) {
    const canonicalProjectId = PROJECT_DIR_TO_ID[dirName] ?? dirName;
    const expectedMinTests = meta.expectedTests[canonicalProjectId] ?? 1;
    const projPath = path.join(projectsDir, dirName);
    const sharedTestsDir = path.join(projPath, 'tests');
    const splitRefTestsDir = path.join(projPath, 'reference', 'tests');
    const splitStarterTestsDir = path.join(projPath, 'starter', 'tests');

    let refCmd;
    let starterCmd;

    if (existsSync(sharedTestsDir)) {
      refCmd = {
        cwd: projPath,
        env: buildSafePythonEnv(process.env, { AIFORGE_TARGET: 'reference', PYTHONPATH: '' }),
      };
      starterCmd = {
        cwd: projPath,
        env: buildSafePythonEnv(process.env, { AIFORGE_TARGET: 'starter', PYTHONPATH: '' }),
      };
    } else if (existsSync(splitRefTestsDir) && existsSync(splitStarterTestsDir)) {
      refCmd = {
        cwd: path.join(projPath, 'reference'),
        env: buildSafePythonEnv(process.env, { PYTHONPATH: '' }),
      };
      starterCmd = {
        cwd: path.join(projPath, 'starter'),
        env: buildSafePythonEnv(process.env, { PYTHONPATH: '' }),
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

    const refRes = spawnSyncWithTreeTimeout(pythonExe, discoverArgs, {
      cwd: refCmd.cwd,
      env: refCmd.env,
      timeout: 120_000,
    });
    const refCombined = `${refRes.stdout ?? ''}\n${refRes.stderr ?? ''}`;
    const refCounts = parseUnittestOutput(refCombined);
    totalRefTests += refCounts.ran;
    totalRefSkipped += refCounts.skipped;

    const starterRes = spawnSyncWithTreeTimeout(pythonExe, discoverArgs, {
      cwd: starterCmd.cwd,
      env: starterCmd.env,
      timeout: 120_000,
    });

    const starterCombined = `${starterRes.stdout ?? ''}\n${starterRes.stderr ?? ''}`;
    const starterCounts = parseUnittestOutput(starterCombined);
    const refOk =
      refRes.status === 0 &&
      refCounts.skipped <= meta.maxAllowedSkips &&
      refCounts.ran >= expectedMinTests;
    const starterFailedAsExpected =
      starterRes.status === 1 &&
      starterCounts.ran === refCounts.ran &&
      /^FAILED \(.*(?:failures|errors)=\d+/m.test(starterCombined) &&
      !/\bunittest\.loader\._FailedTest\b/.test(starterCombined);

    if (refOk) refPassedCount += 1;
    if (starterFailedAsExpected) starterFailedCount += 1;

    const projectOk = refOk && starterFailedAsExpected;
    const skipNote = refCounts.skipped > 0 ? `, skipped=${refCounts.skipped}` : '';
    console.log(
      `  [project] ${dirName}: reference=${refOk ? 'PASS' : 'FAIL'} (${refCounts.ran} tests${skipNote}), starter=${starterFailedAsExpected ? 'FAIL (expected)' : 'FAILURE NOT VERIFIED'}`,
    );
    if (!refOk) {
      console.error(refRes.error?.message || refCombined.trim());
    }
    if (!starterFailedAsExpected) {
      console.error(starterRes.error?.message || starterCombined.trim());
    }
    results.push({ name: dirName, ok: projectOk, ran: refCounts.ran, skipped: refCounts.skipped });
  }

  const allOk =
    projectDirs.length > 0 &&
    refPassedCount === projectDirs.length &&
    starterFailedCount === projectDirs.length;

  return {
    status: allOk ? 0 : 1,
    durationSec: ((Date.now() - start) / 1000).toFixed(1),
    summary: `${refPassedCount}/${projectDirs.length} reference pass (${totalRefTests} tests, ${totalRefSkipped} skips), ${starterFailedCount}/${projectDirs.length} starter fail`,
  };
}

const isCli =
  typeof process.argv[1] === 'string' &&
  pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url;

if (isCli) {
  const cliArgs = process.argv.slice(2).filter((a) => a !== '--');
  const receiptIdx = cliArgs.indexOf('--receipt');
  if (receiptIdx !== -1) {
    const projectId = cliArgs[receiptIdx + 1];
    const targetIdx = cliArgs.indexOf('--target');
    const targetVariant =
      targetIdx !== -1 && cliArgs[targetIdx + 1] ? cliArgs[targetIdx + 1] : 'starter';
    const wsIdx = cliArgs.indexOf('--workspace-dir');
    const workspaceDir = wsIdx !== -1 && cliArgs[wsIdx + 1] ? cliArgs[wsIdx + 1] : null;
    if (!projectId || projectId.startsWith('--')) {
      console.error('Usage: npm run verify:project -- <projectId> [--workspace-dir <path>]');
      process.exit(1);
    }
    process.exit(runSingleProjectReceiptVerify(process.cwd(), projectId, targetVariant, workspaceDir));
  } else {
    console.log('=== Running verify:projects (Python projects starter-fail / reference-pass) ===');
    const res = runPythonProjectsCheck(process.cwd());
    console.log(`Summary: ${res.summary} (${res.durationSec}s)`);
    process.exit(res.status);
  }
}
