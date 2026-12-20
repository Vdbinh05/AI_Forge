#!/usr/bin/env node
/**
 * AI Forge V3 — Automated Linter for Hints, Keys, Test Imports, and Negative Mutants.
 * Reusable in Wave 4–7 across all 460 exercises + 15 assessments.
 *
 * Usage:
 *   node lint_hints_keys_mutants.mjs [--repo <path>] [--baseline <path>] [--json <outPath>] [--static-only] [--strict]
 */

import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

function parseArgs(argv) {
  const args = {
    repo: process.cwd(),
    baseline: process.env.AIFORGE_BASELINE_JSONL || '',
    jsonOut: null,
    staticOnly: false,
    strict: false,
  };
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (a === '--repo' && argv[i + 1]) args.repo = argv[++i];
    else if (a === '--baseline' && argv[i + 1]) args.baseline = argv[++i];
    else if (a === '--json' && argv[i + 1]) args.jsonOut = argv[++i];
    else if (a === '--static-only') args.staticOnly = true;
    else if (a === '--strict') args.strict = true;
  }
  return args;
}

const CHOICE_SPOILER_RE =
  /(?:đáp\s*án\s*(?:đúng\s*)?(?:là|:)|chọn\s+(?:phương\s*án|đáp\s*án)|phương\s*án\s*đúng\s*(?:là|:)|kết\s*quả\s*in\s*ra\s*(?:là|:))/iu;
const RAW_ID_RE = /\b(?:ex|lesson|skill|assess)-(?:p\d{2}|dsa|eng|da|diag)-[a-z0-9-]+\b/gi;
const DEV_PATH_RE = new RegExp(['d:\\code web\\study' + 'ai', 'c:\\users\\[^\\\s]+', '/home/[^/\s]+/study' + 'ai'].join('|'), 'i');
const GENERIC_VAR_RE = /\b([a-z][a-z0-9_]*)\b/gi;

function normalizeText(s) {
  return String(s ?? '')
    .toLowerCase()
    .normalize('NFC')
    .replace(/[`*_]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function tokenize(s) {
  return (normalizeText(s).match(/[\p{L}\p{N}_.-]+/gu) ?? []).filter((t) => t.length >= 2);
}

function hintSkeleton(s) {
  return String(s ?? '')
    .replace(/`[^`]+`/g, '<CODE>')
    .replace(/\b(?:ex|lesson|skill|assess)-[a-z0-9-]+\b/gi, '<ID>')
    .replace(/\d+(?:\.\d+)?/g, '<NUM>')
    .replace(/\s+/g, ' ')
    .trim();
}

function loadOwnerMap(baselinePath) {
  const owners = new Map();
  if (!baselinePath || !fs.existsSync(baselinePath)) return owners;
  for (const line of fs.readFileSync(baselinePath, 'utf8').trim().split(/\r?\n/)) {
    if (!line.trim()) continue;
    const row = JSON.parse(line);
    owners.set(row.id, row.owner);
  }
  return owners;
}

function loadAllExercises(repo, owners) {
  const exDir = path.join(repo, 'content', 'exercises');
  const out = [];
  for (const f of fs.readdirSync(exDir).filter((x) => x.endsWith('.json')).sort()) {
    const parsed = JSON.parse(fs.readFileSync(path.join(exDir, f), 'utf8'));
    for (const ex of parsed.exercises ?? []) {
      out.push({ ...ex, _file: `content/exercises/${f}`, _owner: owners.get(ex.id) ?? 'unknown' });
    }
  }
  return out;
}

function loadAllAssessments(repo, owners) {
  const aDir = path.join(repo, 'content', 'assessments');
  const out = [];
  for (const f of fs.readdirSync(aDir).filter((x) => x.endsWith('.json')).sort()) {
    const parsed = JSON.parse(fs.readFileSync(path.join(aDir, f), 'utf8'));
    for (const a of parsed.assessments ?? []) {
      out.push({ ...a, _file: `content/assessments/${f}`, _owner: owners.get(a.id) ?? 'unknown' });
    }
  }
  return out;
}

function detectRepeatedHintTemplates(exercises) {
  const sigMap = new Map();
  for (const ex of exercises) {
    const hints = [...(ex.hints ?? [])].sort((a, b) => a.level - b.level);
    const l1to4 = hints.filter((h) => h.level >= 1 && h.level <= 4).map((h) => hintSkeleton(h.contentVi));
    const sig = l1to4.join(' || ');
    if (!sigMap.has(sig)) sigMap.set(sig, []);
    sigMap.get(sig).push(ex);
  }
  const clusters = [];
  const affectedMap = new Map();
  for (const [sig, list] of sigMap.entries()) {
    if (list.length >= 2) {
      clusters.push({
        size: list.length,
        signaturePreview: sig.slice(0, 180),
        files: [...new Set(list.map((e) => e._file))],
        owners: list.reduce((acc, e) => { acc[e._owner] = (acc[e._owner] ?? 0) + 1; return acc; }, {}),
        ids: list.map((e) => e.id),
      });
      for (const e of list) {
        affectedMap.set(e.id, { clusterSize: list.length, file: e._file, owner: e._owner });
      }
    }
  }
  clusters.sort((a, b) => b.size - a.size);
  return { clusters, affectedMap };
}

function auditHintsAndKeys(exercises, assessments) {
  const rawIdLeaks = [];
  const devPathLeaks = [];
  const preL6AnswerLeaks = [];
  const l6RefMismatches = [];
  const choiceContradictions = [];
  const codingL5MissingScaffold = [];
  const thinAssessmentCodeTests = [];

  for (const ex of exercises) {
    const isChoice = ex.modality === 'MCQ' || ex.modality === 'PREDICT_OUTPUT';
    const promptClean = normalizeText(ex.promptMarkdownVi);
    const hints = ex.hints ?? [];

    // Dev path check in prompt, hints, explanation, starter
    for (const [field, val] of [
      ['promptMarkdownVi', ex.promptMarkdownVi],
      ['explanationVi', ex.explanationVi],
      ['starterCode', ex.starterCode],
      ...hints.map((h) => [`hints[L${h.level}]`, h.contentVi]),
    ]) {
      if (DEV_PATH_RE.test(String(val ?? ''))) {
        devPathLeaks.push({ id: ex.id, owner: ex._owner, file: ex._file, field });
      }
    }

    for (const h of hints) {
      if (h.level <= 5) {
        const rawMatches = String(h.contentVi ?? '').match(RAW_ID_RE) ?? [];
        if (rawMatches.length > 0) {
          rawIdLeaks.push({ id: ex.id, owner: ex._owner, file: ex._file, level: h.level, leakedIds: [...new Set(rawMatches)] });
        }
      }
    }

    if (isChoice) {
      const opts = ex.optionsVi ?? [];
      const cIdx = ex.correctOptionIndex;
      const cOpt = String(opts[cIdx] ?? '').trim();
      const cOptNorm = normalizeText(cOpt);
      const wrongNorm = opts.filter((_, i) => i !== cIdx).map((w) => normalizeText(w)).join(' ');

      for (const h of hints) {
        if (h.level > 5) continue;
        const hText = String(h.contentVi ?? '');
        const hNorm = normalizeText(hText);
        if (CHOICE_SPOILER_RE.test(hNorm)) {
          preL6AnswerLeaks.push({ id: ex.id, owner: ex._owner, file: ex._file, level: h.level, kind: 'CHOICE_SPOILER_PHRASE' });
        } else if (cOptNorm.length >= 10 && hNorm.includes(cOptNorm) && !promptClean.includes(cOptNorm)) {
          preL6AnswerLeaks.push({ id: ex.id, owner: ex._owner, file: ex._file, level: h.level, kind: 'VERBATIM_OPTION_IN_HINT' });
        } else if (ex.modality === 'PREDICT_OUTPUT') {
          const target = cOpt.replace(/^`|`$/g, '').trim();
          const bt = [...hText.matchAll(/`([^`]+)`/g)].map((m) => m[1].trim());
          if (target.length >= 1 && bt.includes(target) && !promptClean.includes(target.toLowerCase()) && !wrongNorm.includes(target.toLowerCase())) {
            preL6AnswerLeaks.push({ id: ex.id, owner: ex._owner, file: ex._file, level: h.level, kind: 'PREDICT_OUTPUT_BACKTICK_SPOILER' });
          }
        }
      }

      // Counter-Option Contradiction check on referenceSolution + L6
      const l6Text = hints.find((h) => h.level === 6)?.contentVi ?? '';
      const keySurface = new Set([...tokenize(ex.referenceSolution), ...tokenize(l6Text)]);
      if (typeof cIdx === 'number' && opts[cIdx] && keySurface.size > 0) {
        const optSets = opts.map((o) => new Set(tokenize(o)));
        const cSet = optSets[cIdx];
        const uniqueCorrect = [...cSet].filter((t) => optSets.every((s, idx) => idx === cIdx || !s.has(t)));
        const cHits = uniqueCorrect.filter((t) => keySurface.has(t));
        for (let j = 0; j < opts.length; j += 1) {
          if (j === cIdx) continue;
          const uniqueWrong = [...optSets[j]].filter((t) => !cSet.has(t) && t.length >= 4);
          const wHits = uniqueWrong.filter((t) => keySurface.has(t));
          if (wHits.length > cHits.length && cHits.length === 0 && wHits.length >= 2) {
            choiceContradictions.push({ id: ex.id, owner: ex._owner, file: ex._file, correctOptionIndex: cIdx, suspectedIndex: j, wHits });
            break;
          }
        }
      }
    } else {
      // Coding exercise L5 placeholder check & L6 alignment check
      const l5 = hints.find((h) => h.level === 5)?.contentVi ?? '';
      if (!l5.includes('___') && ex.modality === 'COLD_START') {
        codingL5MissingScaffold.push({ id: ex.id, owner: ex._owner, file: ex._file });
      }
      const l6 = hints.find((h) => h.level === 6)?.contentVi ?? '';
      const codeMatch = l6.match(/```(?:python)?\s*([\s\S]*?)```/i);
      const refNorm = String(ex.referenceSolution ?? '').replace(/\r\n?/g, '\n').trim();
      if (codeMatch) {
        const l6Norm = codeMatch[1].replace(/\r\n?/g, '\n').trim();
        if (l6Norm !== refNorm) {
          l6RefMismatches.push({ id: ex.id, owner: ex._owner, file: ex._file, reason: 'L6_CODE_BLOCK_DIFFERS_FROM_REF' });
        }
      }
    }
  }

  for (const a of assessments) {
    for (const q of a.questions ?? []) {
      const qid = `${a.id}#${q.id}`;
      if (q.type === 'CODE_DEBUG') {
        const tcs = q.testCases ?? [];
        const hidCount = tcs.filter((t) => t.visibility === 'HIDDEN').length;
        if (tcs.length < 3 || hidCount < 1) {
          thinAssessmentCodeTests.push({
            id: qid,
            owner: a._owner,
            file: a._file,
            totalTests: tcs.length,
            hiddenTests: hidCount,
          });
        }
      }
    }
  }

  return {
    rawIdLeaks,
    devPathLeaks,
    preL6AnswerLeaks,
    l6RefMismatches,
    choiceContradictions,
    codingL5MissingScaffold,
    thinAssessmentCodeTests,
  };
}

function runPythonChecks(repo, exercises, assessments) {
  const { resolvePythonExecutable } = spawnSync('node', ['-e', ''], { encoding: 'utf8' });
  const resolverUrl = pathToFileURL(path.join(repo, 'scripts/resolve-python.mjs')).href;
  return import(resolverUrl).then(({ resolvePythonExecutable: resolvePy }) => {
    const pyExe = path.join(repo, '.venv', 'stabilization-projects', 'Scripts', 'python.exe');
    const resolvedPy = fs.existsSync(pyExe) ? pyExe : resolvePy(repo);
    const codingEx = exercises.filter((e) => ['FILL_BLANK', 'DEBUG_REPAIR', 'COLD_START'].includes(e.modality));
    const assessCodeQs = assessments.flatMap((a) =>
      (a.questions ?? []).filter((q) => q.type === 'CODE_DEBUG').map((q) => ({ ...q, _qid: `${a.id}#${q.id}`, _file: a._file, _owner: a._owner })),
    );

    const pyScript = `
import ast, builtins, contextlib, io, json, sqlite3, symtable, sys, time, traceback

payload = json.loads(sys.stdin.read())
BUILTINS = set(dir(builtins)) | {'__name__', '__file__', '__doc__', '_aiforge_user_code'}

def exported(src):
    try:
        t = ast.parse(src)
    except Exception:
        return set()
    s = set()
    for n in t.body:
        if isinstance(n, (ast.FunctionDef, ast.AsyncFunctionDef, ast.ClassDef)): s.add(n.name)
        elif isinstance(n, ast.Assign):
            for tg in n.targets:
                for sub in ast.walk(tg):
                    if isinstance(sub, ast.Name): s.add(sub.id)
        elif isinstance(n, ast.AnnAssign) and isinstance(n.target, ast.Name): s.add(n.target.id)
    return s

def unbound_globals(code_str, ref_exports):
    try:
        st = symtable.symtable(code_str, '<tc>', 'exec')
    except Exception:
        return []
    out = set()
    def walk_st(tbl, parent_locals):
        cur = set(parent_locals)
        for sym in tbl.get_symbols():
            if sym.is_assigned() or sym.is_imported() or sym.is_parameter() or sym.is_namespace():
                cur.add(sym.get_name())
        for sym in tbl.get_symbols():
            nm = sym.get_name()
            if (sym.is_global() or sym.is_free()) and not sym.is_assigned() and not sym.is_imported() and not sym.is_parameter():
                if nm not in cur and nm not in BUILTINS and nm not in ref_exports:
                    out.add(nm)
        for child in tbl.get_children():
            walk_st(child, cur)
    walk_st(st, set())
    return sorted(out)

def check_except_pass(tc_code):
    try:
        tree = ast.parse(tc_code)
    except Exception:
        return False
    for node in ast.walk(tree):
        if isinstance(node, ast.ExceptHandler):
            is_broad = node.type is None or (isinstance(node.type, ast.Name) and node.type.id in ('Exception', 'BaseException'))
            has_assert_inside = any(isinstance(sub, ast.Assert) for sub in ast.walk(node))
            only_pass = len(node.body) == 1 and isinstance(node.body[0], ast.Pass)
            if is_broad and only_pass:
                return True
    return False

class _TimeOut(Exception): pass

def run_suite(code_str, stdin_text, tcs, limit_s=1.2):
    lines = stdin_text.splitlines() if stdin_text else []
    it = iter(lines)
    def _mock_in(_p=""):
        try: return next(it)
        except StopIteration: raise EOFError()
    old_in = builtins.input
    builtins.input = _mock_in
    ns = {"__name__": "__main__", "input": _mock_in, "_aiforge_user_code": code_str}
    buf = io.StringIO()
    deadline = time.perf_counter() + limit_s
    def _tr(frame, event, arg):
        if event == "line" and frame.f_code.co_filename.startswith("<") and time.perf_counter() > deadline:
            raise _TimeOut("Wall-clock guard")
        return _tr
    try:
        sys.settrace(_tr)
        with contextlib.redirect_stdout(buf):
            exec(compile(code_str, "<learner_code.py>", "exec"), ns)
            for tc in tcs:
                tns = ns.copy()
                tns["_aiforge_user_code"] = code_str
                exec(compile(tc["testCode"], f"<test_{tc['id']}>", "exec"), tns)
        return True, "", ""
    except Exception as exc:
        return False, type(exc).__name__, str(exc)[:180]
    finally:
        sys.settrace(None)
        builtins.input = old_in

unbound_exercises = []
unbound_assessments = []
missing_sqlite_pkg = []
except_pass_tautologies = []
ref_failures = []
surviving_mutants = []
starter_identical_mutants = []
broken_mutants = []
timeout_mutants = []
mutants_checked = 0

for ex in payload["exercises"]:
    ref = ex["ref"]
    exp = exported(ref)
    g = set()
    used_sq = "sqlite3" in ref or any("sqlite3" in tc["testCode"] for tc in ex["tcs"])
    if used_sq and "sqlite3" not in ex["req"]:
        missing_sqlite_pkg.append({"id": ex["id"], "owner": ex["owner"], "file": ex["file"], "requiredPackages": ex["req"]})
    for tc in ex["tcs"]:
        g.update(unbound_globals(tc["testCode"], exp))
        if check_except_pass(tc["testCode"]):
            except_pass_tautologies.append({"id": ex["id"], "owner": ex["owner"], "file": ex["file"], "tcId": tc["id"]})
    if g:
        unbound_exercises.append({"id": ex["id"], "owner": ex["owner"], "file": ex["file"], "symbols": sorted(g)})

    ok, et, em = run_suite(ref, ex.get("stdin", ""), ex["tcs"], 4.0)
    if not ok:
        ref_failures.append({"id": ex["id"], "owner": ex["owner"], "file": ex["file"], "excType": et, "excMsg": em})

    starter_norm = ex.get("starter", "").strip()
    for m_idx, mut in enumerate(ex.get("mutants", [])):
        mutants_checked += 1
        if mut.strip() == starter_norm:
            starter_identical_mutants.append({"id": ex["id"], "owner": ex["owner"], "file": ex["file"], "mutantIndex": m_idx})
        mok, met, mem = run_suite(mut, ex.get("stdin", ""), ex["tcs"], 1.2)
        if mok:
            surviving_mutants.append({"id": ex["id"], "owner": ex["owner"], "file": ex["file"], "mutantIndex": m_idx})
        elif met in ("SyntaxError", "ImportError", "ModuleNotFoundError", "IndentationError"):
            broken_mutants.append({"id": ex["id"], "owner": ex["owner"], "file": ex["file"], "mutantIndex": m_idx, "excType": met, "excMsg": mem})
        elif met == "_TimeOut":
            timeout_mutants.append({"id": ex["id"], "owner": ex["owner"], "file": ex["file"], "mutantIndex": m_idx})

for aq in payload["assessments"]:
    ref = aq["ref"]
    exp = exported(ref)
    g = set()
    if ("sqlite3" in ref or any("sqlite3" in tc["testCode"] for tc in aq["tcs"])) and "sqlite3" not in aq["req"]:
        missing_sqlite_pkg.append({"id": aq["id"], "owner": aq["owner"], "file": aq["file"], "requiredPackages": aq["req"]})
    for tc in aq["tcs"]:
        g.update(unbound_globals(tc["testCode"], exp))
        if check_except_pass(tc["testCode"]):
            except_pass_tautologies.append({"id": aq["id"], "owner": aq["owner"], "file": aq["file"], "tcId": tc["id"]})
    if g:
        unbound_assessments.append({"id": aq["id"], "owner": aq["owner"], "file": aq["file"], "symbols": sorted(g)})
    ok, et, em = run_suite(ref, "", aq["tcs"], 2.0)
    if not ok:
        ref_failures.append({"id": aq["id"], "owner": aq["owner"], "file": aq["file"], "excType": et, "excMsg": em})

print(json.dumps({
    "mutantsChecked": mutants_checked,
    "unboundExercises": unbound_exercises,
    "unboundAssessments": unbound_assessments,
    "missingSqliteRequiredPackages": missing_sqlite_pkg,
    "exceptPassTautologies": except_pass_tautologies,
    "refFailures": ref_failures,
    "survivingMutants": surviving_mutants,
    "starterIdenticalMutants": starter_identical_mutants,
    "brokenMutants": broken_mutants,
    "timeoutMutants": timeout_mutants,
}))
`;

    // Split exercises into non-torch and torch to stay well under 25s
    const isTorch = (e) => /\btorch\b/.test(e.referenceSolution ?? '') || (e.testCases ?? []).some((t) => /\btorch\b/.test(t.testCode ?? ''));
    const batches = [
      {
        exercises: codingEx.filter((e) => !isTorch(e)).map((e) => ({
          id: e.id, owner: e._owner, file: e._file, req: e.requiredPackages ?? [],
          ref: e.referenceSolution ?? '', starter: e.starterCode ?? '', stdin: e.stdinDefault ?? '',
          tcs: e.testCases ?? [], mutants: e.negativeMutants ?? [],
        })),
        assessments: assessCodeQs.map((q) => ({
          id: q._qid, owner: q._owner, file: q._file, req: q.requiredPackages ?? [],
          ref: q.referenceSolution ?? '', tcs: q.testCases ?? [],
        })),
      },
      {
        exercises: codingEx.filter((e) => isTorch(e)).map((e) => ({
          id: e.id, owner: e._owner, file: e._file, req: e.requiredPackages ?? [],
          ref: e.referenceSolution ?? '', starter: e.starterCode ?? '', stdin: e.stdinDefault ?? '',
          tcs: e.testCases ?? [], mutants: e.negativeMutants ?? [],
        })),
        assessments: [],
      },
    ];

    const merged = {
      mutantsChecked: 0,
      unboundExercises: [],
      unboundAssessments: [],
      missingSqliteRequiredPackages: [],
      exceptPassTautologies: [],
      refFailures: [],
      survivingMutants: [],
      starterIdenticalMutants: [],
      brokenMutants: [],
      timeoutMutants: [],
    };
    for (const batch of batches) {
      const res = spawnSync(resolvedPy, ['-X', 'utf8', '-c', pyScript], {
        input: JSON.stringify(batch),
        encoding: 'utf8',
        env: { ...process.env, OMP_NUM_THREADS: '1', MKL_NUM_THREADS: '1' },
        maxBuffer: 16 * 1024 * 1024,
        timeout: 24_000,
      });
      if (res.status !== 0) {
        throw new Error(`Python lint batch failed (${res.status}): ${res.stderr}`);
      }
      const part = JSON.parse(res.stdout.trim());
      merged.mutantsChecked += part.mutantsChecked;
      for (const k of Object.keys(merged)) {
        if (Array.isArray(merged[k])) merged[k].push(...part[k]);
      }
    }
    return merged;
  });
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const owners = loadOwnerMap(args.baseline);
  const exercises = loadAllExercises(args.repo, owners);
  const assessments = loadAllAssessments(args.repo, owners);

  const repeated = detectRepeatedHintTemplates(exercises);
  const staticChecks = auditHintsAndKeys(exercises, assessments);
  const pythonChecks = args.staticOnly ? null : await runPythonChecks(args.repo, exercises, assessments);

  const report = {
    repo: args.repo,
    totalExercises: exercises.length,
    totalAssessments: assessments.length,
    totalAssessmentQuestions: assessments.reduce((s, a) => s + (a.questions?.length ?? 0), 0),
    repeatedHintTemplateExercises: repeated.affectedMap.size,
    repeatedHintClusters: repeated.clusters,
    ...staticChecks,
    pythonChecks,
  };

  if (args.jsonOut) {
    fs.writeFileSync(args.jsonOut, JSON.stringify(report, null, 2), 'utf8');
  }

  console.log(JSON.stringify({
    totalExercises: report.totalExercises,
    totalAssessments: report.totalAssessments,
    repeatedHintTemplateExercises: report.repeatedHintTemplateExercises,
    rawIdLeaks: report.rawIdLeaks.length,
    devPathLeaks: report.devPathLeaks.length,
    preL6AnswerLeaks: report.preL6AnswerLeaks.length,
    l6RefMismatches: report.l6RefMismatches.length,
    choiceContradictions: report.choiceContradictions.length,
    thinAssessmentCodeTests: report.thinAssessmentCodeTests.length,
    pythonChecks: pythonChecks
      ? {
          mutantsChecked: pythonChecks.mutantsChecked,
          unboundExercises: pythonChecks.unboundExercises.length,
          unboundAssessments: pythonChecks.unboundAssessments.length,
          missingSqliteRequiredPackages: pythonChecks.missingSqliteRequiredPackages.length,
          exceptPassTautologies: pythonChecks.exceptPassTautologies.length,
          refFailures: pythonChecks.refFailures.length,
          survivingMutants: pythonChecks.survivingMutants.length,
          starterIdenticalMutants: pythonChecks.starterIdenticalMutants.length,
          brokenMutants: pythonChecks.brokenMutants.length,
          timeoutMutants: pythonChecks.timeoutMutants.length,
        }
      : 'skipped (--static-only)',
  }, null, 2));

  if (args.strict) {
    const hardViolations =
      report.repeatedHintTemplateExercises +
      report.rawIdLeaks.length +
      report.devPathLeaks.length +
      report.preL6AnswerLeaks.length +
      report.l6RefMismatches.length +
      report.choiceContradictions.length +
      (pythonChecks
        ? pythonChecks.unboundExercises.length +
          pythonChecks.unboundAssessments.length +
          pythonChecks.missingSqliteRequiredPackages.length +
          pythonChecks.exceptPassTautologies.length +
          pythonChecks.refFailures.length +
          pythonChecks.survivingMutants.length +
          pythonChecks.starterIdenticalMutants.length +
          pythonChecks.brokenMutants.length
        : 0);
    if (hardViolations > 0) {
      process.exit(2);
    }
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
