#!/usr/bin/env python3
"""
AI Forge V2 — M3 Python Example, Reference Solution, Stdout Parity & Negative-Mutant Verifier

Usage:
  python scripts/check-examples/verify.py                  -> Check all discovered lessons, exercises, and assessment CODE_DEBUG items
  python scripts/check-examples/verify.py --scope=phase02  -> Check Phase 0-2 files only
"""

import ast
import contextlib
import importlib.util
import io
import json
import os
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]


def _has_scientific_stack(py_exe: Path) -> bool:
    try:
        probe = subprocess.run(
            [str(py_exe), "-c", "import numpy, pandas, scipy, sklearn, torch, faiss"],
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
            timeout=15,
        )
        return probe.returncode == 0
    except Exception:
        return False


def _maybe_reexec_in_project_venv() -> None:
    if os.environ.get("AIFORGE_RESOLVED_VENV") == "1" or os.environ.get("AIFORGE_PYTHON"):
        return
    candidates = (
        [
            ROOT / ".venv" / "stabilization-projects" / "Scripts" / "python.exe",
            ROOT / ".venv" / "Scripts" / "python.exe",
        ]
        if os.name == "nt"
        else [
            ROOT / ".venv" / "stabilization-projects" / "bin" / "python",
            ROOT / ".venv" / "bin" / "python",
        ]
    )
    current = Path(sys.executable).resolve()
    existing = [c.resolve() for c in candidates if c.exists()]
    chosen = next((c for c in existing if _has_scientific_stack(c)), existing[0] if existing else None)
    if chosen is not None and chosen != current:
        env = dict(os.environ)
        env["AIFORGE_RESOLVED_VENV"] = "1"
        env.setdefault("OMP_NUM_THREADS", "1")
        env.setdefault("MKL_NUM_THREADS", "1")
        completed = subprocess.run(
            [str(chosen), "-X", "utf8", str(Path(__file__).resolve()), *sys.argv[1:]],
            cwd=str(ROOT),
            env=env,
        )
        sys.exit(completed.returncode)


_maybe_reexec_in_project_venv()

ARGS = set(sys.argv[1:])
SCOPE_PHASE02 = "--scope=phase02" in ARGS

PACKAGE_TO_IMPORT = {
    "numpy": "numpy",
    "pandas": "pandas",
    "matplotlib": "matplotlib",
    "scikit-learn": "sklearn",
    "sklearn": "sklearn",
    "scipy": "scipy",
    "torch": "torch",
    "torchvision": "torchvision",
    "transformers": "transformers",
    "sentence-transformers": "sentence_transformers",
    "faiss": "faiss",
    "faiss-cpu": "faiss",
    "pillow": "PIL",
    "pil": "PIL",
    "pydantic": "pydantic",
    "fastapi": "fastapi",
    "requests": "requests",
    "httpx": "httpx",
    "sqlite3": "sqlite3",
    "json": "json",
    "math": "math",
    "collections": "collections",
    "re": "re",
    "pathlib": "pathlib",
}


def has_package(pkg_name: str) -> bool:
    mod_name = PACKAGE_TO_IMPORT.get(pkg_name.lower(), pkg_name.replace("-", "_"))
    try:
        return importlib.util.find_spec(mod_name) is not None
    except (ImportError, ValueError):
        return False


def can_execute_locally(required_packages: list[str], runtime: str) -> tuple[bool, list[str]]:
    if runtime == "LOCAL_WSL2_DOCKER":
        return False, ["LOCAL_WSL2_DOCKER"]
    missing = [p for p in required_packages if not has_package(p)]
    return len(missing) == 0, missing


def normalize_output(text: str) -> str:
    lines = text.replace("\r\n", "\n").splitlines()
    return "\n".join(line.rstrip() for line in lines).strip()


def run_code_with_stdin(code: str, test_cases: list[dict], stdin_default: str, label: str) -> str:
    stdin_lines = (stdin_default or "").splitlines()
    stdin_iter = iter(stdin_lines)

    def _mock_input(_prompt="", _it=stdin_iter):
        try:
            return next(_it)
        except StopIteration as exc:
            raise EOFError("stdin exhausted") from exc

    ns = {"__name__": "__main__", "input": _mock_input, "_aiforge_user_code": code}
    out_buf = io.StringIO()
    err_buf = io.StringIO()
    with contextlib.redirect_stdout(out_buf), contextlib.redirect_stderr(err_buf):
        exec(compile(code, label, "exec", optimize=0), ns)
        for tc in test_cases:
            # Fixture imports and names cannot repair missing globals in learner functions.
            exec(compile(tc["testCode"], f"{label}_{tc['id']}", "exec", optimize=0), ns.copy())
    return out_buf.getvalue()


def syntax_check(code: str, label: str) -> None:
    ast.parse(code, filename=label)
    compile(code, label, "exec")


failures: list[str] = []
stats = {
    "lessons_native_regular_track": 0,
    "lessons_native_gpu_track": 0,
    "lessons_syntax_only": 0,
    "lessons_non_python": 0,
    "exercises_native_regular_track": 0,
    "exercises_native_gpu_track": 0,
    "exercises_syntax_only": 0,
    "negative_empty_verified": 0,
    "negative_starter_verified": 0,
    "negative_mutants_verified": 0,
    "assessment_debug_starter_failed": 0,
    "assessment_debug_ref_passed": 0,
    "assessment_debug_syntax_only": 0,
}

# 1. Discover and verify all lessons (including deterministic stdout vs expectedOutput parity)
lessons_root = ROOT / "content" / "lessons"
lesson_files = sorted(lessons_root.glob("*/*.json"))
if SCOPE_PHASE02:
    lesson_files = [
        p for p in lesson_files if p.parent.name in ("phase-00", "phase-01", "phase-02")
    ]

for lf in lesson_files:
    data = json.loads(lf.read_text(encoding="utf-8"))
    example = data.get("runnableCodeExample", {})
    lang = example.get("language", "python")
    if lang != "python":
        stats["lessons_non_python"] += 1
        continue

    code = example.get("code", "")
    req_pkgs = data.get("requiredPackages", [])
    runtime = data.get("executionRuntime", "PYODIDE_BROWSER")
    can_exec, missing_or_hw = can_execute_locally(req_pkgs, runtime)

    if can_exec:
        lesson_stdin = iter(["5", "0.001"])

        def _lesson_input(_prompt="", _it=lesson_stdin):
            try:
                return next(_it)
            except StopIteration:
                return "0"

        ns = {"__name__": "__main__", "input": _lesson_input}
        out_buf = io.StringIO()
        err_buf = io.StringIO()
        try:
            with contextlib.redirect_stdout(out_buf), contextlib.redirect_stderr(err_buf):
                exec(compile(code, lf.name, "exec"), ns)
            if not example.get("nonDeterministicOutput", False):
                actual_norm = normalize_output(out_buf.getvalue())
                expected_norm = normalize_output(example.get("expectedOutput", ""))
                if actual_norm != expected_norm:
                    failures.append(
                        f"Lesson example {lf.name} stdout != expectedOutput:\n"
                        f"    actual  : {actual_norm!r}\n"
                        f"    expected: {expected_norm!r}"
                    )
                    continue
            if runtime == "LOCAL_RTX4060_GPU":
                stats["lessons_native_gpu_track"] += 1
            else:
                stats["lessons_native_regular_track"] += 1
        except Exception as exc:
            failures.append(f"Lesson example {lf.name} runtime execution failed: {exc}")
    else:
        try:
            syntax_check(code, lf.name)
            stats["lessons_syntax_only"] += 1
        except Exception as exc:
            failures.append(
                f"Lesson example {lf.name} syntax check failed ({missing_or_hw}): {exc}"
            )

# 2. Discover and verify all coding exercises + negative mutant tests
ex_files = sorted((ROOT / "content" / "exercises").glob("*.json"))
if SCOPE_PHASE02:
    ex_files = [p for p in ex_files if p.name in ("phase-01-vertical.json", "phase-00-02.json")]

for ef in ex_files:
    ex_data = json.loads(ef.read_text(encoding="utf-8"))
    for ex in ex_data.get("exercises", []):
        modality = ex.get("modality")
        if modality in ("MCQ", "PREDICT_OUTPUT"):
            continue

        ex_id = ex["id"]
        ref_code = ex.get("referenceSolution", "")
        starter_code = ex.get("starterCode", "")
        test_cases = ex.get("testCases", [])
        stdin_default = ex.get("stdinDefault", "")
        req_pkgs = ex.get("requiredPackages", [])
        runtime = ex.get("executionRuntime", "PYODIDE_BROWSER")
        can_exec, _ = can_execute_locally(req_pkgs, runtime)

        if not test_cases:
            failures.append(f"Exercise {ex_id} ({ef.name}) missing testCases")
            continue

        if can_exec:
            # Positive test: referenceSolution MUST pass all testCases
            try:
                run_code_with_stdin(ref_code, test_cases, stdin_default, ex_id)
                if runtime == "LOCAL_RTX4060_GPU":
                    stats["exercises_native_gpu_track"] += 1
                else:
                    stats["exercises_native_regular_track"] += 1
            except Exception as exc:
                failures.append(f"Exercise {ex_id} ({ef.name}) referenceSolution failed: {exc}")
                continue

            # Every executable exercise must reject a blank submission.
            try:
                run_code_with_stdin("", test_cases, stdin_default, f"{ex_id}_empty")
            except Exception:
                stats["negative_empty_verified"] += 1
            else:
                failures.append(f"Empty submission unexpectedly passed all tests for {ex_id} ({ef.name})")

            # Negative mutant 1: starterCode MUST fail testCases
            if starter_code:
                starter_passed = False
                try:
                    run_code_with_stdin(starter_code, test_cases, stdin_default, f"{ex_id}_starter")
                    starter_passed = True
                except Exception:
                    stats["negative_starter_verified"] += 1
                if starter_passed:
                    failures.append(
                        f"Negative test FAILED on {ex_id} ({ef.name}): starterCode unexpectedly passed all testCases!"
                    )

            # Negative mutant 2: explicit negativeMutants MUST parse cleanly, define target symbols, and fail testCases
            ref_tree = ast.parse(ref_code, filename=ex_id)
            public_ref_defs = [
                node.name
                for node in ref_tree.body
                if isinstance(node, (ast.FunctionDef, ast.AsyncFunctionDef, ast.ClassDef))
                and not node.name.startswith("_")
            ]
            starter_classes: list[str] = []
            if starter_code.strip():
                try:
                    st_tree = ast.parse(starter_code, filename=f"{ex_id}_starter")
                    starter_classes = [
                        node.name for node in st_tree.body if isinstance(node, ast.ClassDef)
                    ]
                except SyntaxError:
                    starter_classes = []
            required_mutant_defs = list(dict.fromkeys([*public_ref_defs, *starter_classes]))

            for idx, mutant_code in enumerate(ex.get("negativeMutants", [])):
                try:
                    mut_tree = ast.parse(mutant_code, filename=f"{ex_id}_mutant_{idx}")
                except SyntaxError as exc:
                    failures.append(
                        f"Negative mutant INVALID on {ex_id} ({ef.name}): mutant[{idx}] has SyntaxError ({exc}) instead of testing logic!"
                    )
                    continue
                mut_defs = {
                    node.name
                    for node in mut_tree.body
                    if isinstance(node, (ast.FunctionDef, ast.AsyncFunctionDef, ast.ClassDef))
                }
                missing_defs = [d for d in required_mutant_defs if d not in mut_defs]
                if missing_defs:
                    failures.append(
                        f"Negative mutant INVALID on {ex_id} ({ef.name}): mutant[{idx}] missing target definition(s) {missing_defs} (got {sorted(mut_defs)})!"
                    )
                    continue

                mutant_passed = False
                try:
                    run_code_with_stdin(
                        mutant_code, test_cases, stdin_default, f"{ex_id}_mutant_{idx}"
                    )
                    mutant_passed = True
                except Exception:
                    stats["negative_mutants_verified"] += 1
                if mutant_passed:
                    failures.append(
                        f"Negative mutant FAILED on {ex_id} ({ef.name}): mutant[{idx}] unexpectedly passed!"
                    )
        else:
            try:
                syntax_check(ref_code, ex_id)
                for tc in test_cases:
                    syntax_check(tc["testCode"], f"{ex_id}_{tc['id']}")
                stats["exercises_syntax_only"] += 1
            except Exception as exc:
                failures.append(f"Exercise {ex_id} ({ef.name}) syntax check failed: {exc}")

# 3. Verify CODE_DEBUG assessment questions: starterCode FAILS AND referenceSolution PASSES
assess_files = sorted((ROOT / "content" / "assessments").glob("*.json"))
if SCOPE_PHASE02:
    assess_files = [p for p in assess_files if p.name == "ASSESSMENTS.json"]

for af in assess_files:
    a_data = json.loads(af.read_text(encoding="utf-8"))
    for a in a_data.get("assessments", []):
        for q in a.get("questions", []):
            if q.get("type") != "CODE_DEBUG":
                continue
            starter = q.get("starterCode", "")
            ref_sol = q.get("referenceSolution", "")
            test_cases = q.get("testCases", [])
            if not starter or not test_cases:
                failures.append(f"Assessment {a['id']}#{q['id']} missing starterCode or testCases")
                continue

            try:
                run_code_with_stdin(starter, test_cases, "", f"{a['id']}_{q['id']}_starter")
                failures.append(
                    f"Assessment CODE_DEBUG negative check FAILED on {a['id']}#{q['id']}: starterCode already passes!"
                )
            except ModuleNotFoundError:
                try:
                    syntax_check(starter, f"{a['id']}_{q['id']}_starter")
                    if ref_sol:
                        syntax_check(ref_sol, f"{a['id']}_{q['id']}_ref")
                    stats["assessment_debug_syntax_only"] += 1
                except Exception as exc:
                    failures.append(f"Assessment {a['id']}#{q['id']} syntax invalid: {exc}")
                continue
            except Exception:
                stats["assessment_debug_starter_failed"] += 1

            if not ref_sol:
                failures.append(f"Assessment CODE_DEBUG {a['id']}#{q['id']} missing referenceSolution")
            else:
                try:
                    run_code_with_stdin(ref_sol, test_cases, "", f"{a['id']}_{q['id']}_ref")
                    stats["assessment_debug_ref_passed"] += 1
                except Exception as exc:
                    failures.append(
                        f"Assessment CODE_DEBUG {a['id']}#{q['id']} referenceSolution failed: {exc}"
                    )

if failures:
    print("Python verification FAILED:", file=sys.stderr)
    for f in failures:
        print(" -", f, file=sys.stderr)
    sys.exit(1)

print(
    "Python verification PASSED "
    f"({'phase02' if SCOPE_PHASE02 else 'full'}): "
    f"lessons(native_regular_track={stats['lessons_native_regular_track']}, native_gpu_track={stats['lessons_native_gpu_track']}, syntax_only={stats['lessons_syntax_only']}, non_py={stats['lessons_non_python']}), "
    f"exercises(native_regular_track={stats['exercises_native_regular_track']}, native_gpu_track={stats['exercises_native_gpu_track']}, syntax_only={stats['exercises_syntax_only']}), "
    f"negative_checks(empty={stats['negative_empty_verified']}, starter={stats['negative_starter_verified']}, mutants={stats['negative_mutants_verified']}, assess_starter_fail={stats['assessment_debug_starter_failed']}, assess_ref_pass={stats['assessment_debug_ref_passed']}, assess_syntax={stats['assessment_debug_syntax_only']})."
)
