#!/usr/bin/env node
/**
 * Local Python Exercise Verifier for AI Forge V2 (AUD-01).
 * Usage:
 *   npm run verify:exercise -- <exerciseId> <solutionFilePath>
 */

import { spawnSync } from 'node:child_process';
import { createHash, createHmac } from 'node:crypto';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { resolvePythonExecutable } from '../resolve-python.mjs';

const ROOT = process.cwd();
const LOCAL_RECEIPT_HMAC_KEY = 'AIFORGE_V2_LOCAL_VERIFY_SECRET_V1';

const rawArgs = process.argv.slice(2).filter((a) => a !== '--');
if (rawArgs.length < 2) {
  console.error('Usage: npm run verify:exercise -- <exerciseId> <filePath>');
  process.exit(1);
}

const [exerciseId, targetFileArg] = rawArgs;
const targetFilePath = path.resolve(ROOT, targetFileArg);

if (!existsSync(targetFilePath)) {
  console.error(`Solution file not found: ${targetFilePath}`);
  process.exit(1);
}

function findExercise(id) {
  const exDir = path.join(ROOT, 'content', 'exercises');
  for (const file of readdirSync(exDir).filter((f) => f.endsWith('.json')).sort()) {
    const data = JSON.parse(readFileSync(path.join(exDir, file), 'utf8'));
    const match = (data.exercises ?? []).find((e) => e.id === id);
    if (match) return match;
  }
  return null;
}

const exercise = findExercise(exerciseId);
if (!exercise) {
  console.error(`Unknown exercise ID: ${exerciseId}`);
  process.exit(1);
}

if (!Array.isArray(exercise.testCases) || exercise.testCases.length === 0) {
  console.error(`Exercise ${exerciseId} has no testCases to verify.`);
  process.exit(1);
}

const learnerCode = readFileSync(targetFilePath, 'utf8');

const pyDriver = `
import contextlib
import io
import json
import sys

payload = json.loads(sys.stdin.read())
user_code = payload["userCode"]
stdin_text = payload.get("stdinDefault", "")
test_cases = payload["testCases"]
mutants = payload.get("negativeMutants", [])

def exec_suite(code_src):
    lines = stdin_text.splitlines() if stdin_text else []
    it = iter(lines)
    def _mock_in(_prompt="", _it=it):
        try:
            return next(_it)
        except StopIteration:
            raise EOFError("stdin exhausted")
    ns = {"__name__": "__main__", "input": _mock_in, "_aiforge_user_code": code_src}
    out = io.StringIO()
    with contextlib.redirect_stdout(out):
        exec(compile(code_src, "<learner_solution.py>", "exec", optimize=0), ns)
        for tc in test_cases:
            exec(compile(tc["testCode"], f"<test_{tc['id']}>", "exec", optimize=0), ns.copy())
    return out.getvalue()

passed_tests = 0
try:
    stdout = exec_suite(user_code)
    passed_tests = len(test_cases)
except Exception as exc:
    print(json.dumps({"ok": False, "stage": "learner", "error": f"{type(exc).__name__}: {exc}"}))
    sys.exit(2)

for idx, mut in enumerate(mutants):
    try:
        exec_suite(mut)
        print(json.dumps({"ok": False, "stage": "mutant", "error": f"Negative mutant #{idx} unexpectedly passed"}))
        sys.exit(3)
    except Exception:
        pass

print(json.dumps({
    "ok": True,
    "passedTests": passed_tests,
    "totalTests": len(test_cases),
    "mutantsChecked": len(mutants),
    "stdout": stdout[:500]
}))
`;

const pythonExe = resolvePythonExecutable(ROOT);
const res = spawnSync(pythonExe, ['-X', 'utf8', '-c', pyDriver], {
  cwd: ROOT,
  input: JSON.stringify({
    userCode: learnerCode,
    stdinDefault: exercise.stdinDefault ?? '',
    testCases: exercise.testCases,
    negativeMutants: exercise.negativeMutants ?? [],
  }),
  encoding: 'utf8',
  timeout: 60_000,
});

if (res.status !== 0) {
  console.error(`Verification FAILED for ${exerciseId}:`);
  console.error(res.error?.message || res.stdout || res.stderr || `Exit ${res.status}`);
  process.exit(res.status ?? 1);
}

const parsed = JSON.parse((res.stdout ?? '').trim());
const normalizedCode = learnerCode.replace(/\r\n/g, '\n').trim();
const codeSha256Prefix = createHash('sha256').update(normalizedCode, 'utf8').digest('hex').slice(0, 16);
const mutantsVerified = (exercise.negativeMutants ?? []).length > 0 ? 1 : 0;
if (!mutantsVerified) {
  console.error(`Exercise ${exerciseId} lacks negativeMutants; cannot issue verified receipt.`);
  process.exit(1);
}

const canonicalPayload = `aiforge-receipt-v1|${exerciseId}|${codeSha256Prefix}|${parsed.passedTests}|${parsed.totalTests}|${mutantsVerified}`;
const sig = createHmac('sha256', LOCAL_RECEIPT_HMAC_KEY)
  .update(canonicalPayload, 'utf8')
  .digest('hex')
  .slice(0, 24);
const receipt = `AIFORGE-RECEIPT-V1:${exerciseId}:${codeSha256Prefix}:${parsed.passedTests}:${parsed.totalTests}:${mutantsVerified}:${sig}`;

console.log(`Exercise ${exerciseId} PASSED (${parsed.passedTests}/${parsed.totalTests} tests, ${parsed.mutantsChecked} negative mutants rejected).`);
console.log(`Receipt (paste into CodePlaygroundPanel):`);
console.log(receipt);
