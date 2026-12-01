export const BLOCKED_PYODIDE_ROOT_MODULES = [
  'js',
  'pyodide_js',
  'pyodide',
  'urllib',
  'http',
  'socket',
  'ftplib',
  'poplib',
  'imaplib',
  'smtplib',
  'telnetlib',
  'xmlrpc',
  'ssl',
  '_socket',
  '_ssl',
] as const;

const BLOCKED_ROOTS_PYTHON_LITERAL = BLOCKED_PYODIDE_ROOT_MODULES.map((m) => `"${m}"`).join(', ');

export const HARNESS_PYTHON = `
import builtins
import io
import json
import sys
import traceback

_AIFORGE_BLOCKED_ROOTS = frozenset({${BLOCKED_ROOTS_PYTHON_LITERAL}})

class _AiForgeBlockedFinder:
    @classmethod
    def find_spec(cls, fullname, path=None, target=None):
        root = fullname.split(".", 1)[0]
        if root in _AIFORGE_BLOCKED_ROOTS:
            raise ImportError(
                f"Module '{fullname}' bị chặn trong sandbox trình duyệt của AI Forge V2."
            )
        return None

def _aiforge_execute(user_code, stdin_text, test_cases_json):
    stdin_lines = stdin_text.splitlines() if stdin_text else []
    stdin_iter = iter(stdin_lines)

    def _safe_input(prompt=""):
        if prompt:
            sys.stdout.write(str(prompt))
        try:
            return next(stdin_iter)
        except StopIteration:
            raise EOFError("Hết dòng dữ liệu trong Stdin khi gọi input().")

    stdout_buf = io.StringIO()
    stderr_buf = io.StringIO()
    old_stdout, old_stderr = sys.stdout, sys.stderr
    old_input = builtins.input
    old_import = builtins.__import__
    old_meta_path = list(sys.meta_path)

    saved_blocked_modules = {}
    for mod_name in list(sys.modules.keys()):
        if mod_name.split(".", 1)[0] in _AIFORGE_BLOCKED_ROOTS:
            saved_blocked_modules[mod_name] = sys.modules.pop(mod_name)

    def _safe_import(name, globals=None, locals=None, fromlist=(), level=0):
        if name:
            root = name.split(".", 1)[0]
            if root in _AIFORGE_BLOCKED_ROOTS:
                raise ImportError(
                    f"Module '{name}' bị chặn trong sandbox trình duyệt của AI Forge V2."
                )
        if level > 0 and globals:
            pkg = globals.get("__package__") or ""
            if pkg.split(".", 1)[0] in _AIFORGE_BLOCKED_ROOTS:
                raise ImportError(
                    f"Module '{pkg}' bị chặn trong sandbox trình duyệt của AI Forge V2."
                )
        return old_import(name, globals, locals, fromlist, level)

    sys.stdout = stdout_buf
    sys.stderr = stderr_buf
    builtins.input = _safe_input
    builtins.__import__ = _safe_import
    sys.meta_path.insert(0, _AiForgeBlockedFinder())

    namespace = {"__name__": "__main__", "_aiforge_user_code": user_code}
    runtime_error = ""
    test_results = []

    try:
        exec(compile(user_code, "<learner_code.py>", "exec"), namespace)
        cases = json.loads(test_cases_json) if test_cases_json else []
        for tc in cases:
            tc_id = tc["id"]
            tc_name = tc["nameVi"]
            tc_vis = tc["visibility"]
            tc_code = tc["testCode"]
            try:
                exec(compile(tc_code, f"<test_{tc_id}>", "exec", optimize=0), namespace.copy())
                test_results.append({
                    "id": tc_id,
                    "nameVi": tc_name,
                    "visibility": tc_vis,
                    "passed": True,
                    "error": ""
                })
            except Exception as exc:
                test_results.append({
                    "id": tc_id,
                    "nameVi": tc_name,
                    "visibility": tc_vis,
                    "passed": False,
                    "error": f"{type(exc).__name__}: {exc}"
                })
    except Exception:
        runtime_error = traceback.format_exc()
    finally:
        sys.stdout = old_stdout
        sys.stderr = old_stderr
        builtins.input = old_input
        builtins.__import__ = old_import
        sys.meta_path[:] = old_meta_path
        sys.modules.update(saved_blocked_modules)

    return json.dumps({
        "stdout": stdout_buf.getvalue(),
        "stderr": stderr_buf.getvalue(),
        "runtimeError": runtime_error,
        "testResults": test_results
    })
`;
