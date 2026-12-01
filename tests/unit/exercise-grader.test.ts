import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const EXERCISE = 'ex-p01-11-json-summary';

describe('local Python exercise verifier', () => {
  it.each([
    {
      example: 'alternative serializer with a function-local import',
      code: 'def encode_report(data):\n    from json import JSONEncoder\n    return JSONEncoder(ensure_ascii=False).encode(data)\n',
      passes: true,
    },
    {
      example: 'missing learner import despite an import in the fixture',
      code: 'def encode_report(data):\n    return json.dumps(data, ensure_ascii=False)\n',
      passes: false,
    },
    { example: 'blank solution', code: '', passes: false },
    {
      example: 'hardcoded output for the visible test',
      code: 'def encode_report(data):\n    return \'{"ten": "Ph\u1ee5c h\u1ed3i"}\'\n',
      passes: false,
    },
    {
      example: 'integer substituted for boolean',
      code: 'import json\ndef encode_report(data):\n    encoded = dict(data)\n    if "ok" in encoded:\n        encoded["ok"] = int(encoded["ok"])\n    return json.dumps(encoded, ensure_ascii=False)\n',
      passes: false,
    },
  ])('grades $example', ({ code, passes }) => {
    const directory = mkdtempSync(path.join(tmpdir(), 'aiforge-grading-'));
    try {
      const solution = path.join(directory, 'solution.py');
      writeFileSync(solution, code, 'utf8');
      const result = spawnSync(
        process.execPath,
        ['scripts/verify-exercise/verify.mjs', EXERCISE, solution],
        {
          cwd: process.cwd(),
          env: { ...process.env, PYTHONOPTIMIZE: '1' },
          encoding: 'utf8',
        },
      );
      expect(result.status, result.stderr).toBe(passes ? 0 : 2);
      expect(result.stdout.includes('AIFORGE-RECEIPT-V1:')).toBe(passes);
    } finally {
      rmSync(directory, { recursive: true, force: true });
    }
  });
});
