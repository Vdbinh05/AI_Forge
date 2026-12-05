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
import ast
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


class _AiForgeVisibleAssertEnricher(ast.NodeTransformer):
    def __init__(self, source_code):
        super().__init__()
        self._source = source_code
        self._counter = 0

    def visit_Assert(self, node):
        if node.msg is not None:
            return node
        expr_src = ast.get_source_segment(self._source, node.test) or "assert"
        if (
            isinstance(node.test, ast.Compare)
            and len(node.test.ops) == 1
            and isinstance(node.test.ops[0], ast.Eq)
            and len(node.test.comparators) == 1
        ):
            self._counter += 1
            lhs_name = f"_af_lhs_{self._counter}"
            rhs_name = f"_af_rhs_{self._counter}"
            assign_lhs = ast.copy_location(
                ast.Assign(
                    targets=[ast.Name(id=lhs_name, ctx=ast.Store())],
                    value=node.test.left,
                ),
                node,
            )
            assign_rhs = ast.copy_location(
                ast.Assign(
                    targets=[ast.Name(id=rhs_name, ctx=ast.Store())],
                    value=node.test.comparators[0],
                ),
                node,
            )
            msg_expr = ast.JoinedStr(
                values=[
                    ast.Constant(value="Nhận được "),
                    ast.FormattedValue(
                        value=ast.Name(id=lhs_name, ctx=ast.Load()),
                        conversion=114,
                    ),
                    ast.Constant(value=" != kỳ vọng "),
                    ast.FormattedValue(
                        value=ast.Name(id=rhs_name, ctx=ast.Load()),
                        conversion=114,
                    ),
                    ast.Constant(value=f" [kiểm tra: {expr_src}]"),
                ]
            )
            enriched_assert = ast.copy_location(
                ast.Assert(
                    test=ast.Compare(
                        left=ast.Name(id=lhs_name, ctx=ast.Load()),
                        ops=[ast.Eq()],
                        comparators=[ast.Name(id=rhs_name, ctx=ast.Load())],
                    ),
                    msg=msg_expr,
                ),
                node,
            )
            return [assign_lhs, assign_rhs, enriched_assert]

        return ast.copy_location(
            ast.Assert(
                test=node.test,
                msg=ast.Constant(value=f"Điều kiện không thỏa: {expr_src}"),
            ),
            node,
        )


def _format_clean_learner_traceback(exc, user_code):
    user_lines = user_code.splitlines()
    if isinstance(exc, SyntaxError):
        return "".join(traceback.format_exception_only(type(exc), exc)).rstrip()

    raw_frames = traceback.extract_tb(exc.__traceback__)
    filtered = []
    for frame in raw_frames:
        fn = frame.filename or ""
        if fn == "<learner_code.py>" or (
            not fn.startswith("<exec")
            and not fn.startswith("<string")
            and "_pyodide" not in fn
            and "pyodide" not in fn
            and frame.name != "_aiforge_execute"
        ):
            line_text = frame.line
            if fn == "<learner_code.py>" and 1 <= frame.lineno <= len(user_lines):
                line_text = user_lines[frame.lineno - 1].strip()
            filtered.append(
                traceback.FrameSummary(fn, frame.lineno, frame.name, line=line_text)
            )

    if not filtered and raw_frames:
        last = raw_frames[-1]
        filtered.append(last)

    parts = ["Traceback (most recent call last):\\n"]
    parts.extend(traceback.format_list(filtered))
    parts.extend(traceback.format_exception_only(type(exc), exc))
    return "".join(parts).rstrip()


def _compile_test_case(tc_code, tc_id, tc_vis):
    filename = f"<test_{tc_id}>"
    if tc_vis == "VISIBLE":
        try:
            tree = ast.parse(tc_code, filename=filename)
            enriched = _AiForgeVisibleAssertEnricher(tc_code).visit(tree)
            ast.fix_missing_locations(enriched)
            return compile(enriched, filename, "exec", optimize=0)
        except Exception:
            pass
    return compile(tc_code, filename, "exec", optimize=0)


def _format_test_failure(exc, tc_vis, tc_name, user_code):
    exc_name = type(exc).__name__
    exc_msg = str(exc).strip()
    learner_line_note = ""
    for frame in reversed(traceback.extract_tb(exc.__traceback__)):
        if frame.filename == "<learner_code.py>":
            user_lines = user_code.splitlines()
            src = (
                user_lines[frame.lineno - 1].strip()
                if 1 <= frame.lineno <= len(user_lines)
                else ""
            )
            learner_line_note = (
                f" (tại dòng {frame.lineno}: {src})" if src else f" (tại dòng {frame.lineno})"
            )
            break

    if tc_vis == "HIDDEN":
        if exc_name == "AssertionError":
            return (
                f"AssertionError: Chưa vượt qua ca kiểm tra ẩn '{tc_name}'. "
                "Hãy kiểm tra thêm điều kiện biên (rỗng/0/âm), kiểu dữ liệu trả về và không sửa trực tiếp tham số đầu vào."
            )
        return f"{exc_name}: Phát sinh ngoại lệ trong ca kiểm tra ẩn '{tc_name}'{learner_line_note}."

    if exc_msg:
        return f"{exc_name}: {exc_msg}{learner_line_note}"
    return f"{exc_name}{learner_line_note}"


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
                compiled_tc = _compile_test_case(tc_code, tc_id, tc_vis)
                exec(compiled_tc, namespace.copy())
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
                    "error": _format_test_failure(exc, tc_vis, tc_name, user_code)
                })
    except Exception as exc:
        runtime_error = _format_clean_learner_traceback(exc, user_code)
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
