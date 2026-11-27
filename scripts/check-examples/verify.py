import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
LESSON_FILES = [
    ROOT / "content/lessons/phase-00/lesson-p00-01.json",
    ROOT / "content/lessons/phase-01/lesson-p01-01.json",
    ROOT / "content/lessons/phase-01/lesson-p01-02.json",
    ROOT / "content/lessons/phase-01/lesson-p01-03.json",
]

failures = []
checked_lessons = 0
checked_exercises = 0

for lf in LESSON_FILES:
    data = json.loads(lf.read_text(encoding="utf-8"))
    example = data["runnableCodeExample"]
    if example["language"] == "python":
        lesson_stdin = iter(["5", "0.001"])

        def _lesson_input(_prompt="", _it=lesson_stdin):
            try:
                return next(_it)
            except StopIteration:
                return "0"

        ns = {"__name__": "__main__", "input": _lesson_input}
        try:
            exec(compile(example["code"], lf.name, "exec"), ns)
            checked_lessons += 1
        except Exception as exc:
            failures.append(f"Lesson example {lf.name} failed: {exc}")

ex_file = ROOT / "content/exercises/phase-01-vertical.json"
ex_data = json.loads(ex_file.read_text(encoding="utf-8"))

for ex in ex_data["exercises"]:
    if ex["modality"] in ("MCQ", "PREDICT_OUTPUT"):
        continue
    code = ex["referenceSolution"]
    stdin_lines = (ex.get("stdinDefault") or "").splitlines()
    stdin_iter = iter(stdin_lines)

    def _mock_input(_prompt="", _it=stdin_iter):
        try:
            return next(_it)
        except StopIteration as exc:
            raise EOFError("stdin exhausted") from exc

    ns = {"__name__": "__main__", "input": _mock_input}
    try:
        exec(compile(code, ex["id"], "exec"), ns)
        for tc in ex.get("testCases", []):
            exec(compile(tc["testCode"], f"{ex['id']}_{tc['id']}", "exec"), ns)
        checked_exercises += 1
    except Exception as exc:
        failures.append(f"Exercise {ex['id']} referenceSolution failed: {exc}")

if failures:
    print("Python example/solution verification FAILED:", file=sys.stderr)
    for f in failures:
        print(" -", f, file=sys.stderr)
    sys.exit(1)

print(
    f"Python examples verification PASSED: {checked_lessons} lesson examples and {checked_exercises} coding exercise reference solutions executed cleanly."
)
