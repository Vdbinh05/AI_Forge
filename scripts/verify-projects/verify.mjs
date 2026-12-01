import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

export function parseUnittestOutput(text) {
  const ranMatch = text.match(/Ran\s+(\d+)\s+tests?/i);
  const skipMatch = text.match(/skipped=(\d+)/i);
  return {
    ran: ranMatch ? Number(ranMatch[1]) : 0,
    skipped: skipMatch ? Number(skipMatch[1]) : 0,
  };
}

export function runPythonProjectsCheck(rootDir = process.cwd()) {
  const start = Date.now();
  const projectsDir = path.join(rootDir, 'projects');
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

    const pythonExe = process.env.AIFORGE_PYTHON || 'python';
    const refRes = spawnSync(pythonExe, discoverArgs, {
      cwd: refCmd.cwd,
      env: refCmd.env,
      encoding: 'utf8',
      timeout: 120_000,
    });
    const refCombined = `${refRes.stdout ?? ''}\n${refRes.stderr ?? ''}`;
    const refCounts = parseUnittestOutput(refCombined);
    totalRefTests += refCounts.ran;
    totalRefSkipped += refCounts.skipped;

    const starterRes = spawnSync(pythonExe, discoverArgs, {
      cwd: starterCmd.cwd,
      env: starterCmd.env,
      encoding: 'utf8',
      timeout: 120_000,
    });

    const starterCombined = `${starterRes.stdout ?? ''}\n${starterRes.stderr ?? ''}`;
    const starterCounts = parseUnittestOutput(starterCombined);
    const refOk = refRes.status === 0 && refCounts.ran > refCounts.skipped;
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

const isCli =
  typeof process.argv[1] === 'string' &&
  pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url;

if (isCli) {
  console.log('=== Running verify:projects (9 Python projects starter-fail / reference-pass) ===');
  const res = runPythonProjectsCheck(process.cwd());
  console.log(`Summary: ${res.summary} (${res.durationSec}s)`);
  process.exit(res.status);
}
