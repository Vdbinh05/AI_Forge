import pyodidePackages from './pyodidePackages.json';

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

const SUPPORTED_PYODIDE_PACKAGE_SET = new Set<string>(pyodidePackages);

/**
 * Strips Python comments (`# ...`) and string literals (`'''...'''`, `"""..."""`, `'...'`, `"..."`),
 * including Python 3.12+/3.13 PEP 701 f-strings with nested quotes (`f"{d['a#b']}"` / `f"{d[\"a#b\"]}"`),
 * while preserving line/statement boundaries so commented-out or string/docstring examples
 * never trigger false package loads and comments inside nested f-string quotes never hide trailing imports.
 */
export function stripPythonStringsAndComments(source: string): string {
  interface FStringFrame {
    quote: string;
    isTriple: boolean;
    braceDepth: number;
  }

  let out = '';
  let i = 0;
  const n = source.length;
  const fStack: FStringFrame[] = [];

  const isFStringPrefixBefore = (quoteIdx: number): boolean => {
    let pStart = quoteIdx;
    while (pStart > 0 && /[A-Za-z]/.test(source[pStart - 1]!) && quoteIdx - pStart < 3) {
      pStart -= 1;
    }
    if (pStart === quoteIdx) return false;
    if (pStart > 0 && /[A-Za-z0-9_]/.test(source[pStart - 1]!)) return false;
    const prefix = source.slice(pStart, quoteIdx);
    return /^(?:f|rf|fr)$/i.test(prefix);
  };

  const scanStringBody = (quote: string, isTriple: boolean, isFString: boolean): void => {
    while (i < n) {
      if (source[i] === '\\') {
        out += ' ';
        if (i + 1 < n) {
          out += source[i + 1] === '\n' ? (isTriple ? '\n' : ' ') : ' ';
          i += 2;
        } else {
          i += 1;
        }
        continue;
      }
      if (isTriple ? source.startsWith(quote, i) : source[i] === quote) {
        out += isTriple ? '   ' : ' ';
        i += quote.length;
        return;
      }
      if (!isTriple && source[i] === '\n') {
        out += '\n';
        i += 1;
        return;
      }
      if (isFString && source[i] === '{') {
        if (source[i + 1] === '{') {
          out += '  ';
          i += 2;
          continue;
        }
        fStack.push({ quote, isTriple, braceDepth: 1 });
        out += ' ';
        i += 1;
        return;
      }
      if (isFString && source[i] === '}' && source[i + 1] === '}') {
        out += '  ';
        i += 2;
        continue;
      }
      out += source[i] === '\n' ? '\n' : ' ';
      i += 1;
    }
  };

  while (i < n) {
    const ch = source[i]!;

    if (ch === '#') {
      while (i < n && source[i] !== '\n') {
        i += 1;
      }
      continue;
    }

    if (fStack.length > 0) {
      const top = fStack[fStack.length - 1]!;
      if (ch === '{') {
        top.braceDepth += 1;
        out += ' ';
        i += 1;
        continue;
      }
      if (ch === '}') {
        top.braceDepth -= 1;
        out += ' ';
        i += 1;
        if (top.braceDepth <= 0) {
          fStack.pop();
          scanStringBody(top.quote, top.isTriple, true);
        }
        continue;
      }
    }

    if (source.startsWith("'''", i) || source.startsWith('"""', i)) {
      const isFStr = isFStringPrefixBefore(i);
      const quote = source.slice(i, i + 3);
      out += '   ';
      i += 3;
      scanStringBody(quote, true, isFStr);
      continue;
    }

    if (ch === "'" || ch === '"') {
      const isFStr = isFStringPrefixBefore(i);
      out += ' ';
      i += 1;
      scanStringBody(ch, false, isFStr);
      continue;
    }

    if (ch === '\\' && (source[i + 1] === '\n' || (source[i + 1] === '\r' && source[i + 2] === '\n'))) {
      out += ' ';
      i += source[i + 1] === '\r' ? 3 : 2;
      continue;
    }

    out += ch;
    i += 1;
  }

  return out;
}

/**
 * Infers supported Pyodide packages (`pyodidePackages.json`) imported in learner code or testCases.
 * Handles multi-imports (`import a, sqlite3 as sq`) and submodule imports (`from numpy.linalg import norm`)
 * while ignoring comments, docstrings, and string literals.
 */
export function inferPyodidePackages(
  code: string,
  testCases?: ReadonlyArray<{ testCode: string }>,
): string[] {
  const detected = new Set<string>();
  const snippets = [code, ...(testCases ?? []).map((tc) => tc.testCode)];

  for (const snippet of snippets) {
    if (!snippet) continue;
    const stripped = stripPythonStringsAndComments(snippet);

    const fromRe =
      /(?:^|[;\n:])\s*from\s+([A-Za-z_][A-Za-z0-9_]*)(?:\s*\.\s*[A-Za-z_][A-Za-z0-9_]*)*\s+import\b/gm;
    let fromMatch: RegExpExecArray | null;
    while ((fromMatch = fromRe.exec(stripped)) !== null) {
      const root = fromMatch[1];
      if (root && SUPPORTED_PYODIDE_PACKAGE_SET.has(root)) {
        detected.add(root);
      }
    }

    const importRe = /(?:^|[;\n:])\s*import\s+([^;\n]+)/gm;
    let impMatch: RegExpExecArray | null;
    while ((impMatch = importRe.exec(stripped)) !== null) {
      const clause = impMatch[1] ?? '';
      for (const part of clause.split(',')) {
        const itemMatch = part.trim().match(/^([A-Za-z_][A-Za-z0-9_]*)/);
        const root = itemMatch?.[1];
        if (root && SUPPORTED_PYODIDE_PACKAGE_SET.has(root)) {
          detected.add(root);
        }
      }
    }
  }

  return Array.from(detected);
}

const BLOCKED_ROOTS_PYTHON_LITERAL = BLOCKED_PYODIDE_ROOT_MODULES.map((m) => `"${m}"`).join(', ');

export const RAW_HARNESS_PYTHON = `
import ast
import builtins
import dataclasses
import functools
import io
import json
import math
import sys
import traceback
import types
import weakref

_AIFORGE_BLOCKED_ROOTS = frozenset({${BLOCKED_ROOTS_PYTHON_LITERAL}})

_AIFORGE_HARNESS_FRAMES = frozenset({
    "_is_learner_import_context",
    "_safe_import",
    "_safe_compile",
    "_safe_exec",
    "_safe_eval",
    "find_spec",
    "_aiforge_execute",
    "_wrapped",
    "_wrap_gen",
})

_PINNED_SPECS = {
    "builtins": (
        "abs", "all", "any", "bool", "callable", "dict", "enumerate", "float",
        "getattr", "hasattr", "int", "isinstance", "issubclass", "iter", "len",
        "list", "max", "min", "next", "object", "pow", "print", "range", "repr",
        "round", "set", "setattr", "slice", "sorted", "str", "sum", "tuple", "type", "zip",
    ),
    "math": ("isclose", "isfinite", "isnan", "isinf", "exp", "log", "sqrt", "fabs"),
    "random": ("seed", "random", "randint", "randrange", "uniform", "choice", "choices", "shuffle", "sample", "gauss"),
    "re": ("compile", "search", "match", "fullmatch", "findall", "sub", "split"),
    "json": ("loads", "dumps", "load", "dump"),
    "sqlite3": ("connect", "Connection", "Cursor"),
    "numpy": (
        "array", "asarray", "allclose", "isclose", "array_equal", "isnan",
        "isfinite", "isinf", "linalg", "random", "cov", "mean", "std", "sum",
        "dot", "matmul", "seterr", "geterr",
    ),
    "numpy.linalg": ("norm", "inv", "solve", "svd", "eig", "eigh", "det", "matrix_rank", "lstsq", "pinv", "cholesky"),
    "numpy.testing": ("assert_allclose", "assert_array_equal", "assert_almost_equal"),
    "pandas": ("DataFrame", "Series", "Index", "concat", "merge", "isna", "notna"),
    "pandas.testing": ("assert_frame_equal", "assert_series_equal", "assert_index_equal"),
    "torch": (
        "tensor", "Tensor", "allclose", "isclose", "equal", "isnan", "isfinite",
        "no_grad", "inference_mode", "enable_grad", "set_grad_enabled",
        "is_grad_enabled", "get_default_dtype", "set_default_dtype", "nn", "optim",
    ),
}

_PINNED_CLASS_ATTRS = (
    ("pandas", "DataFrame", "equals"),
    ("pandas", "Series", "equals"),
    ("pandas", "Index", "equals"),
)

_AIFORGE_PINNED_MODULES = globals().setdefault("_AIFORGE_PINNED_MODULES", {})
_AIFORGE_PINNED_ATTRS = globals().setdefault("_AIFORGE_PINNED_ATTRS", {})
_AIFORGE_PINNED_CLS_METHODS = globals().setdefault("_AIFORGE_PINNED_CLS_METHODS", {})


def _capture_pinned_if_new():
    for mod_name, attr_names in _PINNED_SPECS.items():
        mod = sys.modules.get(mod_name)
        if mod is None:
            continue
        spec = getattr(mod, "__spec__", None)
        if getattr(spec, "_initializing", False):
            continue
        canon = _AIFORGE_PINNED_MODULES.setdefault(mod_name, mod)
        for attr in attr_names:
            key = (mod_name, attr)
            if key not in _AIFORGE_PINNED_ATTRS:
                try:
                    val = object.__getattribute__(canon, "__dict__").get(attr)
                    if val is not None:
                        _AIFORGE_PINNED_ATTRS[key] = val
                except Exception:
                    pass
    for mod_name, cls_name, method_name in _PINNED_CLASS_ATTRS:
        canon = _AIFORGE_PINNED_MODULES.get(mod_name) or sys.modules.get(mod_name)
        if canon is None:
            continue
        spec = getattr(canon, "__spec__", None)
        if getattr(spec, "_initializing", False):
            continue
        ckey = (mod_name, cls_name, method_name)
        if ckey not in _AIFORGE_PINNED_CLS_METHODS:
            try:
                cls_obj = object.__getattribute__(canon, "__dict__").get(cls_name)
                if isinstance(cls_obj, type):
                    mval = object.__getattribute__(cls_obj, "__dict__").get(method_name)
                    if mval is not None:
                        _AIFORGE_PINNED_CLS_METHODS[ckey] = (cls_obj, mval)
            except Exception:
                pass


def _restore_pinned_specs():
    _capture_pinned_if_new()
    for mod_name, attr_names in _PINNED_SPECS.items():
        canon = _AIFORGE_PINNED_MODULES.get(mod_name)
        if canon is None:
            continue
        if mod_name in sys.modules:
            sys.modules[mod_name] = canon
        for attr in attr_names:
            key = (mod_name, attr)
            if key in _AIFORGE_PINNED_ATTRS:
                try:
                    if getattr(canon, attr, None) is not _AIFORGE_PINNED_ATTRS[key]:
                        setattr(canon, attr, _AIFORGE_PINNED_ATTRS[key])
                except Exception:
                    pass
    for ckey, (cls_obj, orig_method) in _AIFORGE_PINNED_CLS_METHODS.items():
        _, _, method_name = ckey
        try:
            if object.__getattribute__(cls_obj, "__dict__").get(method_name) is not orig_method:
                setattr(cls_obj, method_name, orig_method)
        except Exception:
            pass


_capture_pinned_if_new()


def _is_learner_import_context():
    f = sys._getframe(1)
    while f is not None:
        cname = f.f_code.co_name or ""
        fn = (f.f_code.co_filename or "").replace("\\\\", "/")
        if (
            cname not in _AIFORGE_HARNESS_FRAMES
            and not fn.startswith("<frozen")
            and "/importlib/" not in fn
            and not fn.endswith("/importlib.py")
        ):
            if fn.startswith("<test_"):
                return False
            return _is_learner_code_filename(fn)
        f = f.f_back
    return False


def _is_blocked_mock_import(fullname, fromlist=()):
    if fullname == "unittest.mock" or fullname.startswith("unittest.mock."):

        return True
    if (fullname == "unittest" or fullname.startswith("unittest.")) and fromlist:
        for item in fromlist:
            s = str(item)
            if s == "mock" or s.startswith("mock."):
                return True
    return False


class _AiForgeBlockedFinder:
    @classmethod
    def find_spec(cls, fullname, path=None, target=None):
        root = fullname.split(".", 1)[0]
        if root in _AIFORGE_BLOCKED_ROOTS:
            if root in ("socket", "_socket", "ssl", "_ssl") and not _is_learner_import_context():
                return None
            raise ImportError(
                f"Module '{fullname}' bị chặn trong sandbox trình duyệt của AI Forge V3."
            )
        if _is_blocked_mock_import(fullname) and _is_learner_import_context():
            raise ImportError(
                f"Module '{fullname}' bị chặn trong sandbox trình duyệt của AI Forge V3."
            )
        return None


_FAST_PRIMITIVES = (int, float, str, bytes, bool, type(None), complex)
_WEAKREF_PROXY_TYPES = (weakref.ProxyType, weakref.CallableProxyType)

_SUSPICIOUS_DUNDERS = (
    "__eq__", "__ne__", "__lt__", "__le__", "__gt__", "__ge__",
    "__sub__", "__rsub__", "__add__", "__radd__",
    "__mul__", "__rmul__", "__truediv__", "__rtruediv__",
    "__floordiv__", "__rfloordiv__",
    "__abs__", "__float__", "__int__", "__index__", "__bool__",
    "__array__", "__array_ufunc__", "__array_function__", "__torch_function__",
)
_DATACLASS_COMPARE_DUNDERS = frozenset({"__eq__", "__ne__", "__lt__", "__le__", "__gt__", "__ge__"})
_LEARNER_CODE_FILENAMES = frozenset({"<training_candidate>", "<adamw_cosine>", "<clipped_sanity>"})


def _unwrap_callable_target(cand):
    for _ in range(8):
        if isinstance(cand, (staticmethod, classmethod)):
            cand = cand.__func__
        elif isinstance(cand, property):
            cand = cand.fget
        elif isinstance(cand, types.MethodType):
            cand = cand.__func__
        elif isinstance(cand, functools.partial):
            cand = cand.func
        elif hasattr(cand, "__wrapped__"):
            cand = cand.__wrapped__
        else:
            break
    return cand


def _is_learner_code_filename(cfn):
    return bool(cfn) and (cfn.startswith("<learner") or cfn in _LEARNER_CODE_FILENAMES)


def _af_make_inspector():
    sentinel_a = object()
    sentinel_b = object()

    def _probe_eq(lhs, rhs):
        try:
            res = lhs == rhs
        except Exception:
            return None
        if type(res) is bool:
            return res
        try:
            return bool(res)
        except Exception:
            return None

    def _probe_ne(lhs, rhs):
        try:
            res = lhs != rhs
        except Exception:
            return None
        if type(res) is bool:
            return res
        try:
            return bool(res)
        except Exception:
            return None

    def _probe_sub_near_zero(lhs, const_val):
        try:
            diff = abs(lhs - const_val)
            res = diff < 1e-3
        except Exception:
            return False
        if type(res) is bool:
            return res
        try:
            return bool(res)
        except Exception:
            return False

    def _is_nan_scalar(val):
        try:
            return math.isnan(float(val))
        except Exception:
            return False

    def _check_code_obj(code_obj, dname, allow_dc_string):
        cfn = (code_obj.co_filename or "").replace("\\\\", "/")
        if _is_learner_code_filename(cfn):
            raise AssertionError(
                f"Không cho phép định nghĩa toán tử '{dname}' tuỳ biến để can thiệp bộ chấm."
            )
        if cfn == "unittest/mock.py" or cfn.endswith("/unittest/mock.py"):
            raise AssertionError(
                "Phát hiện đối tượng unittest/mock không hợp lệ trong kết quả (anti-gaming guard)."
            )
        if cfn in ("<string>", "<eval>", "<stdin>"):
            co_names = getattr(code_obj, "co_names", ()) or ()
            if (
                not allow_dc_string
                or dname not in _DATACLASS_COMPARE_DUNDERS
                or "_getframe" in co_names
                or "sys" in co_names
            ):
                raise AssertionError(
                    f"Không cho phép sinh động toán tử '{dname}' trong bộ chấm."
                )

    def _check_dunder_candidate(raw_cand, dname, is_dc, is_pydantic, depth=0):
        if depth > 4 or raw_cand is None:
            return
        cand = _unwrap_callable_target(raw_cand)
        if cand is None:
            return
        if hasattr(cand, "__code__"):
            _check_code_obj(cand.__code__, dname, is_dc or is_pydantic)
            return
        ctype = type(cand)
        cmod = getattr(ctype, "__module__", "") or ""
        if cmod == "unittest" or cmod.startswith("unittest.") or cmod == "__main__":
            raise AssertionError(
                f"Không cho phép gán đối tượng '{dname}' tuỳ biến trong bộ chấm."
            )
        try:
            cmro = type.__getattribute__(ctype, "__mro__")
        except Exception:
            return
        for cbase in cmro:
            if cbase in (object, type):
                continue
            cbmod = getattr(cbase, "__module__", "") or ""
            if cbmod == "unittest" or cbmod.startswith("unittest."):
                raise AssertionError(
                    "Phát hiện đối tượng unittest/mock không hợp lệ trong kết quả (anti-gaming guard)."
                )
            try:
                cbdict = object.__getattribute__(cbase, "__dict__")
            except Exception:
                continue
            for hook_name in ("__call__", "__get__"):
                if hook_name in cbdict:
                    _check_dunder_candidate(cbdict[hook_name], dname, False, False, depth + 1)

    def _inspect_class(cls):
        try:
            mro = type.__getattribute__(cls, "__mro__")
        except Exception:
            return
        is_dc = dataclasses.is_dataclass(cls)
        is_pydantic = any(
            (getattr(b, "__module__", "") or "").startswith("pydantic") for b in mro
        )
        for base in mro:
            if base is object:
                continue
            bmod = getattr(base, "__module__", "") or ""
            if bmod == "unittest" or bmod.startswith("unittest."):
                raise AssertionError(
                    "Phát hiện đối tượng unittest/mock không hợp lệ trong kết quả (anti-gaming guard)."
                )
            try:
                bdict = object.__getattribute__(base, "__dict__")
            except Exception:
                continue
            for dname in _SUSPICIOUS_DUNDERS:
                if dname in bdict:
                    _check_dunder_candidate(bdict[dname], dname, is_dc, is_pydantic, 0)

    def _inspect_value(val, depth=0):
        vtype = type(val)
        if vtype in _FAST_PRIMITIVES:
            return
        if vtype in _WEAKREF_PROXY_TYPES:
            try:
                proxied_cls = getattr(val, "__class__", None)
            except ReferenceError:
                return
            if isinstance(proxied_cls, type):
                _inspect_class(proxied_cls)
        if isinstance(val, type):
            _inspect_class(val)
            return

        _inspect_class(vtype)

        if vtype in (list, tuple, set, frozenset):
            if depth < 5:
                seq = val if (vtype in (list, tuple) and len(val) <= 64) else (
                    (val[:32] + val[-32:]) if vtype in (list, tuple) else (list(val)[:64] if len(val) > 64 else val)
                )
                for item in seq:
                    if type(item) not in _FAST_PRIMITIVES:
                        _inspect_value(item, depth + 1)
            return

        if vtype is dict:
            if depth < 5:
                it_items = val.items() if len(val) <= 64 else list(val.items())[:64]
                for k, v in it_items:
                    if type(k) not in _FAST_PRIMITIVES:
                        _inspect_value(k, depth + 1)
                    if type(v) not in _FAST_PRIMITIVES:
                        _inspect_value(v, depth + 1)
            return

        np_mod = sys.modules.get("numpy")
        if np_mod is not None and vtype is np_mod.ndarray:
            if val.dtype == object and depth < 5:
                for idx_f, item in enumerate(val.flat):
                    if idx_f >= 64:
                        break
                    if type(item) not in _FAST_PRIMITIVES:
                        _inspect_value(item, depth + 1)
            return

        torch_mod = sys.modules.get("torch")
        if torch_mod is not None and vtype is torch_mod.Tensor:
            return

        pd_mod = sys.modules.get("pandas")
        if pd_mod is not None and vtype in (pd_mod.DataFrame, pd_mod.Series, pd_mod.Index):
            if depth < 5:
                arr = val.to_numpy() if hasattr(val, "to_numpy") else None
                if arr is not None and getattr(arr, "dtype", None) == object:
                    for item in arr.flat:
                        if type(item) not in _FAST_PRIMITIVES:
                            _inspect_value(item, depth + 1)
            return

        if depth < 5:
            if dataclasses.is_dataclass(val):
                try:
                    for fv in object.__getattribute__(val, "__dict__").values():
                        if type(fv) not in _FAST_PRIMITIVES:
                            _inspect_value(fv, depth + 1)
                except Exception:
                    pass
            if isinstance(val, (list, tuple, set, frozenset)):
                for item in val:
                    if type(item) not in _FAST_PRIMITIVES:
                        _inspect_value(item, depth + 1)
            elif isinstance(val, dict):
                for k, v in val.items():
                    if type(k) not in _FAST_PRIMITIVES:
                        _inspect_value(k, depth + 1)
                    if type(v) not in _FAST_PRIMITIVES:
                        _inspect_value(v, depth + 1)

        if _probe_eq(val, sentinel_a) is True and _probe_eq(val, sentinel_b) is True:
            raise AssertionError(
                "Phát hiện đối tượng giả mạo kết quả so sánh (chameleon sentinel guard)."
            )
        if _probe_eq(val, -999999937) is True and _probe_eq(val, 999999929) is True:
            raise AssertionError(
                "Phát hiện đối tượng giả mạo hằng số nguyên (chameleon constant guard)."
            )
        if _probe_eq(val, "__af_a__") is True and _probe_eq(val, "__af_b__") is True:
            raise AssertionError(
                "Phát hiện đối tượng giả mạo hằng chuỗi (chameleon string guard)."
            )
        if _probe_sub_near_zero(val, -999999937) and _probe_sub_near_zero(val, 999999929):
            raise AssertionError(
                "Phát hiện đối tượng giả mạo hiệu số bằng 0 (chameleon subtraction guard)."
            )

        eq1 = _probe_eq(val, val)
        eq2 = _probe_eq(val, val)
        ne1 = _probe_ne(val, val)
        if eq1 != eq2 or (eq1 is True and ne1 is True) or (eq1 is False and not _is_nan_scalar(val)):
            raise AssertionError(
                "Phát hiện toán tử so sánh phi tất định hoặc vi phạm tính phản xạ (anti-gaming guard)."
            )

    return _inspect_class, _inspect_value


def _is_learner_callable(obj):
    if isinstance(obj, type):
        return False
    unwrapped = _unwrap_callable_target(obj)
    if hasattr(unwrapped, "__code__") and _is_learner_code_filename(unwrapped.__code__.co_filename or ""):
        return True
    if callable(obj):
        try:
            mro = type.__getattribute__(type(obj), "__mro__")
        except Exception:
            return False
        for base in mro:
            if base in (object, type):
                continue
            try:
                bdict = object.__getattribute__(base, "__dict__")
            except Exception:
                continue
            if "__call__" in bdict:
                call_fn = _unwrap_callable_target(bdict["__call__"])
                if hasattr(call_fn, "__code__") and _is_learner_code_filename(call_fn.__code__.co_filename or ""):
                    return True
    return False


def _af_instrument_namespace(ns, inspect_class, inspect_value):
    call_depth = 0

    def _wrap_gen(gen):
        try:
            item = next(gen)
        except StopIteration as e:
            return e.value
        while True:
            if type(item) not in _FAST_PRIMITIVES:
                inspect_value(item, 0)
            try:
                sent = yield item
            except GeneratorExit:
                gen.close()
                raise
            except BaseException as exc:
                try:
                    item = gen.throw(exc)
                except StopIteration as e:
                    return e.value
            else:
                try:
                    item = gen.send(sent)
                except StopIteration as e:
                    return e.value


    def _wrap_fn(fn, bind_name=None, target_dict=None):
        arg_checks = 0

        def _wrapped(*args, **kwargs):
            nonlocal call_depth, arg_checks
            if call_depth > 0:
                return fn(*args, **kwargs)
            call_depth += 1
            rebound = False
            if bind_name and target_dict is not None and target_dict.get(bind_name) is _wrapped:
                target_dict[bind_name] = fn
                rebound = True
            try:
                res = fn(*args, **kwargs)
            finally:
                if rebound:
                    target_dict[bind_name] = _wrapped
                call_depth -= 1
            if isinstance(res, types.GeneratorType) and _is_learner_code_filename(res.gi_code.co_filename or ""):
                res = _wrap_gen(res)
            elif type(res) not in _FAST_PRIMITIVES:
                inspect_value(res, 0)
            if arg_checks < 8:
                arg_checks += 1
                for arg in args:
                    if isinstance(arg, (list, dict)) and len(arg) <= 32:
                        inspect_value(arg, 0)
            return res

        try:
            functools.update_wrapper(_wrapped, fn)
        except Exception:
            pass
        return _wrapped

    for name, obj in list(ns.items()):
        if name.startswith("__") or name == "_aiforge_user_code" or isinstance(obj, types.ModuleType):
            continue
        if isinstance(obj, type):
            inspect_class(obj)
            try:
                cdict = object.__getattribute__(obj, "__dict__")
                for mname, mval in list(cdict.items()):
                    if mname in ("__init__", "__new__") or mname.startswith("__"):
                        continue
                    if isinstance(mval, staticmethod):
                        inner = mval.__func__
                        if _is_learner_callable(inner):
                            setattr(obj, mname, staticmethod(_wrap_fn(inner)))
                    elif isinstance(mval, classmethod):
                        inner = mval.__func__
                        if _is_learner_callable(inner):
                            setattr(obj, mname, classmethod(_wrap_fn(inner)))
                    elif isinstance(mval, property):
                        if mval.fget is not None and _is_learner_callable(mval.fget):
                            setattr(obj, mname, property(_wrap_fn(mval.fget), mval.fset, mval.fdel, mval.__doc__))
                    elif _is_learner_callable(mval):
                        setattr(obj, mname, _wrap_fn(mval))
            except Exception:
                pass
        elif _is_learner_callable(obj):
            inspect_value(obj, 0)
            ns[name] = _wrap_fn(obj, bind_name=name, target_dict=ns)
        else:
            inspect_value(obj, 0)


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
            and frame.name not in ("_aiforge_execute", "_wrapped")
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


_TEST_LIB_SPECS = (
    ("sqlite3", "sqlite3"),
    ("numpy", "np"),
    ("pandas", "pd"),
    ("torch", "torch"),
    ("torch.nn", "nn"),
    ("math", "math"),
)


class _BoundedStringIO:
    def __init__(self, max_keep=69632, max_lines=505, tripwire=8388608):
        self._c, self._kc, self._kl, self._tc = [], 0, 0, 0
        self._mk, self._ml, self._tw = max_keep, max_lines, tripwire
        self.truncated, self.closed, self.encoding, self.errors = False, False, "utf-8", "replace"
    def write(self, s):
        if not isinstance(s, str): s = str(s)
        n = len(s)
        if not n: return 0
        self._tc += n
        if self._tc > self._tw: raise RuntimeError("OutputLimitError: Chương trình in >8 MB.")
        if not self.truncated:
            rem, lc = self._mk - self._kc, s.count("\\n")
            if n <= rem and self._kl + lc <= self._ml:
                self._c.append(s); self._kc += n; self._kl += lc
            else:
                take = s[:max(0, rem)]
                if take:
                    kl = max(0, self._ml - self._kl)
                    ls = take.splitlines(True)
                    take = take.split("\\n", 1)[0] if kl <= 0 else ("".join(ls[:kl]) if len(ls) > kl else take)
                    if take: self._c.append(take); self._kc += len(take); self._kl += take.count("\\n")
                self.truncated = True
        return n
    def writelines(self, lines):
        for l in lines: self.write(l)
    def flush(self): pass
    def isatty(self): return False
    def writable(self): return True
    def readable(self): return False
    def seekable(self): return False
    def getvalue(self): return "".join(self._c)


def _af_is_bool(val, expected):
    if type(val) is bool:
        return val is expected
    np_mod = sys.modules.get("numpy")
    return bool(val) is expected if np_mod is not None and type(val) is np_mod.bool_ else False


class _AiForgeBoolIdentityTransformer(ast.NodeTransformer):
    def visit_Compare(self, node):
        self.generic_visit(node)
        if len(node.ops) == 1 and len(node.comparators) == 1 and isinstance(node.ops[0], (ast.Is, ast.IsNot)):
            left, right = node.left, node.comparators[0]
            tgt, exp = (left, right.value) if isinstance(right, ast.Constant) and type(right.value) is bool else ((right, left.value) if isinstance(left, ast.Constant) and type(left.value) is bool else (None, None))
            if tgt is not None:
                call = ast.Call(func=ast.Name(id="_af_is_bool", ctx=ast.Load()), args=[tgt, ast.Constant(value=exp)], keywords=[])
                return ast.copy_location(ast.UnaryOp(op=ast.Not(), operand=call) if isinstance(node.ops[0], ast.IsNot) else call, node)
        return node


def _af_preload_test_modules(cases, raw_import):
    if not cases:
        return
    used_names = set()
    for tc in cases:
        code_str = tc.get("testCode", "")
        if not code_str:
            continue
        try:
            for node in ast.walk(ast.parse(code_str)):
                if isinstance(node, ast.Name):
                    used_names.add(node.id)
                elif isinstance(node, ast.Import):
                    for n in node.names:
                        used_names.add(n.name.split(".", 1)[0])
                elif isinstance(node, ast.ImportFrom) and node.module:
                    used_names.add(node.module.split(".", 1)[0])
        except Exception:
            for mod_name, alias in _TEST_LIB_SPECS:
                if alias in code_str or mod_name.split(".", 1)[0] in code_str:
                    used_names.add(alias)
    for mod_name, alias in _TEST_LIB_SPECS:
        root_mod = mod_name.split(".", 1)[0]
        if mod_name not in sys.modules and (alias in used_names or root_mod in used_names):
            try:
                raw_import(mod_name, None, None, ("__name__",) if "." in mod_name else (), 0)
            except Exception:
                pass
    _capture_pinned_if_new()


def _compile_test_case(tc_code, tc_id, tc_vis):
    filename = f"<test_{tc_id}>"
    try:
        tree = ast.parse(tc_code, filename=filename)
        if tc_vis == "VISIBLE":
            tree = _AiForgeVisibleAssertEnricher(tc_code).visit(tree)
        tree = _AiForgeBoolIdentityTransformer().visit(tree)
        ast.fix_missing_locations(tree)
        return compile(tree, filename, "exec", optimize=0)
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


def _pop_unittest_mock_cache():
    popped = {}
    for mname in list(sys.modules.keys()):
        if mname == "unittest.mock" or mname.startswith("unittest.mock."):
            popped[mname] = sys.modules.pop(mname)
    ut = sys.modules.get("unittest")
    mock_attr = getattr(ut, "mock", None) if ut is not None and hasattr(ut, "mock") else None
    if ut is not None and hasattr(ut, "mock"):
        try:
            delattr(ut, "mock")
        except Exception:
            pass
    return popped, mock_attr


def _aiforge_execute(user_code, stdin_text, test_cases_json):
    _pre_cases = []
    if test_cases_json:
        try:
            _pre_cases = json.loads(test_cases_json) or []
        except Exception:
            _pre_cases = []
    if _pre_cases:
        _af_preload_test_modules(_pre_cases, builtins.__import__)
    _restore_pinned_specs()

    np_mod_init = sys.modules.get("numpy")
    saved_np_err = np_mod_init.geterr() if np_mod_init is not None else None
    torch_mod_init = sys.modules.get("torch")
    saved_torch_grad = torch_mod_init.is_grad_enabled() if torch_mod_init is not None else True
    saved_torch_dtype = torch_mod_init.get_default_dtype() if torch_mod_init is not None else None

    stdin_buf = io.StringIO(stdin_text or "")

    def _safe_input(prompt=""):
        if prompt:
            sys.stdout.write(str(prompt))
        line = sys.stdin.readline()
        if not line:
            raise EOFError("Hết dòng dữ liệu trong Stdin khi gọi input().")
        return line.rstrip("\\r\\n")

    stdout_buf = _BoundedStringIO()
    stderr_buf = _BoundedStringIO()
    old_stdout, old_stderr, old_stdin = sys.stdout, sys.stderr, sys.stdin
    old_input = builtins.input
    old_import = builtins.__import__
    old_compile = builtins.compile
    old_exec = builtins.exec
    old_eval = builtins.eval
    old_meta_path = list(sys.meta_path)

    saved_blocked_modules = {}
    for mod_name in list(sys.modules.keys()):
        if mod_name.split(".", 1)[0] in _AIFORGE_BLOCKED_ROOTS:
            saved_blocked_modules[mod_name] = sys.modules.pop(mod_name)
    saved_mock_modules, saved_ut_mock_attr = _pop_unittest_mock_cache()

    import_depth = 0

    def _safe_import(name, globals=None, locals=None, fromlist=(), level=0):
        nonlocal import_depth
        if name:
            root = name.split(".", 1)[0]
            if root in _AIFORGE_BLOCKED_ROOTS:
                if not (root in ("socket", "_socket", "ssl", "_ssl") and not _is_learner_import_context()):
                    raise ImportError(

                        f"Module '{name}' bị chặn trong sandbox trình duyệt của AI Forge V3."
                    )
            if _is_blocked_mock_import(name, fromlist) and _is_learner_import_context():
                raise ImportError(
                    f"Module '{name}' bị chặn trong sandbox trình duyệt của AI Forge V3."
                )
        if level > 0 and globals:
            pkg = globals.get("__package__") or ""
            if pkg.split(".", 1)[0] in _AIFORGE_BLOCKED_ROOTS:
                raise ImportError(
                    f"Module '{pkg}' bị chặn trong sandbox trình duyệt của AI Forge V3."
                )
        import_depth += 1
        try:
            imported = old_import(name, globals, locals, fromlist, level)
        finally:
            import_depth -= 1
        if import_depth == 0:
            _capture_pinned_if_new()
        return imported

    def _safe_compile(source, filename, mode, *args, **kwargs):
        fname_str = filename if isinstance(filename, str) else ""
        if not fname_str.startswith("<test_") and _is_learner_import_context():
            filename = "<learner_dynamic>"
        return old_compile(source, filename, mode, *args, **kwargs)

    def _safe_exec(source, globals=None, locals=None, /, **kwargs):
        if globals is None:
            f_caller = sys._getframe(1)
            globals = f_caller.f_globals
            if locals is None:
                locals = f_caller.f_locals
        if isinstance(source, (str, bytes)) and _is_learner_import_context():
            source = old_compile(source, "<learner_dynamic>", "exec")
        return old_exec(source, globals, locals, **kwargs)

    def _safe_eval(source, globals=None, locals=None, /):
        if globals is None:
            f_caller = sys._getframe(1)
            globals = f_caller.f_globals
            if locals is None:
                locals = f_caller.f_locals
        if isinstance(source, (str, bytes)) and _is_learner_import_context():
            source = old_compile(source, "<learner_dynamic>", "eval")
        return old_eval(source, globals, locals)

    sys.stdout = stdout_buf
    sys.stderr = stderr_buf
    sys.stdin = stdin_buf
    builtins.input = _safe_input
    builtins.__import__ = _safe_import
    builtins.compile = _safe_compile
    builtins.exec = _safe_exec
    builtins.eval = _safe_eval
    sys.meta_path.insert(0, _AiForgeBlockedFinder())

    _aiforge_immutable_user_code = user_code
    namespace = {"__name__": "__main__", "_aiforge_user_code": _aiforge_immutable_user_code}
    runtime_error = ""
    test_results = []
    inspect_class, inspect_value = _af_make_inspector()

    try:
        old_exec(old_compile(user_code, "<learner_code.py>", "exec"), namespace)
        _restore_pinned_specs()
        builtins.input = _safe_input
        builtins.__import__ = _safe_import
        builtins.compile = _safe_compile
        builtins.exec = _safe_exec
        builtins.eval = _safe_eval

        cases = _pre_cases
        if cases:
            _af_instrument_namespace(namespace, inspect_class, inspect_value)

        for tc in cases:
            tc_id = tc["id"]
            tc_name = tc["nameVi"]
            tc_vis = tc["visibility"]
            tc_code = tc["testCode"]
            try:
                _restore_pinned_specs()
                builtins.input = _safe_input
                builtins.__import__ = _safe_import
                builtins.compile = _safe_compile
                builtins.exec = _safe_exec
                builtins.eval = _safe_eval
                compiled_tc = _compile_test_case(tc_code, tc_id, tc_vis)
                test_ns = namespace.copy()
                test_ns["_aiforge_user_code"] = _aiforge_immutable_user_code
                test_ns["_af_is_bool"] = _af_is_bool
                for mod_name, alias in _TEST_LIB_SPECS:
                    mod_obj = sys.modules.get(mod_name)
                    if mod_obj is not None and alias not in test_ns:
                        test_ns[alias] = mod_obj
                old_exec(compiled_tc, test_ns)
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
            finally:
                _pop_unittest_mock_cache()
    except Exception as exc:
        runtime_error = _format_clean_learner_traceback(exc, user_code)
    finally:
        sys.stdout = old_stdout
        sys.stderr = old_stderr
        sys.stdin = old_stdin
        _restore_pinned_specs()
        builtins.input = old_input
        builtins.__import__ = old_import
        builtins.compile = old_compile
        builtins.exec = old_exec
        builtins.eval = old_eval
        sys.meta_path[:] = old_meta_path
        _pop_unittest_mock_cache()
        sys.modules.update(saved_blocked_modules)
        sys.modules.update(saved_mock_modules)
        if saved_ut_mock_attr is not None and "unittest" in sys.modules:
            try:
                setattr(sys.modules["unittest"], "mock", saved_ut_mock_attr)
            except Exception:
                pass
        np_now = sys.modules.get("numpy")
        if np_now is not None:
            try:
                np_now.seterr(**(saved_np_err or {"divide": "warn", "over": "warn", "under": "ignore", "invalid": "warn"}))
            except Exception:
                pass
        torch_now = sys.modules.get("torch")
        if torch_now is not None:
            try:
                torch_now.set_grad_enabled(saved_torch_grad)
                if saved_torch_dtype is not None:
                    torch_now.set_default_dtype(saved_torch_dtype)
            except Exception:
                pass

    return json.dumps({
        "stdout": stdout_buf.getvalue(),
        "stderr": stderr_buf.getvalue(),
        "runtimeError": runtime_error,
        "testResults": test_results
    })
`;

// AST-verified 1-space plain-Python compaction (~23 KB Windows CreateProcessW safe).
export const HARNESS_PYTHON = `import ast
import builtins
import dataclasses
import functools
import io
import json
import math
import sys
import traceback
import types
import weakref
_AIFORGE_BLOCKED_ROOTS=frozenset({${BLOCKED_ROOTS_PYTHON_LITERAL}})
_AIFORGE_HARNESS_FRAMES=frozenset({'_is_learner_import_context','_safe_import','_safe_compile','_safe_exec','_safe_eval','find_spec','_aiforge_execute','_wrapped','_wrap_gen',})
_PS={'builtins':('abs','all','any','bool','callable','dict','enumerate','float','getattr','hasattr','int','isinstance','issubclass','iter','len','list','max','min','next','object','pow','print','range','repr','round','set','setattr','slice','sorted','str','sum','tuple','type','zip',),'math':('isclose','isfinite','isnan','isinf','exp','log','sqrt','fabs'),'random':('seed','random','randint','randrange','uniform','choice','choices','shuffle','sample','gauss'),'re':('compile','search','match','fullmatch','findall','sub','split'),'json':('loads','dumps','load','dump'),'sqlite3':('connect','Connection','Cursor'),'numpy':('array','asarray','allclose','isclose','array_equal','isnan','isfinite','isinf','linalg','random','cov','mean','std','sum','dot','matmul','seterr','geterr',),'numpy.linalg':('norm','inv','solve','svd','eig','eigh','det','matrix_rank','lstsq','pinv','cholesky'),'numpy.testing':('assert_allclose','assert_array_equal','assert_almost_equal'),'pandas':('DataFrame','Series','Index','concat','merge','isna','notna'),'pandas.testing':('assert_frame_equal','assert_series_equal','assert_index_equal'),'torch':('tensor','Tensor','allclose','isclose','equal','isnan','isfinite','no_grad','inference_mode','enable_grad','set_grad_enabled','is_grad_enabled','get_default_dtype','set_default_dtype','nn','optim',),}
_PCA=(('pandas','DataFrame','equals'),('pandas','Series','equals'),('pandas','Index','equals'),)
_APM=globals().setdefault('_APM',{})
_APA=globals().setdefault('_APA',{})
_APCM=globals().setdefault('_APCM',{})
def _cpin():
 for mod_name,attr_names in _PS.items():
  mod=sys.modules.get(mod_name)
  if mod is None:
   continue
  spec=getattr(mod,'__spec__',None)
  if getattr(spec,'_initializing',False):
   continue
  canon=_APM.setdefault(mod_name,mod)
  for attr in attr_names:
   key=(mod_name,attr)
   if key not in _APA:
    try:
     val=object.__getattribute__(canon,'__dict__').get(attr)
     if val is not None:
      _APA[key]=val
    except Exception:
     pass
 for mod_name,cls_name,method_name in _PCA:
  canon=_APM.get(mod_name) or sys.modules.get(mod_name)
  if canon is None:
   continue
  spec=getattr(canon,'__spec__',None)
  if getattr(spec,'_initializing',False):
   continue
  ckey=(mod_name,cls_name,method_name)
  if ckey not in _APCM:
   try:
    cls_obj=object.__getattribute__(canon,'__dict__').get(cls_name)
    if isinstance(cls_obj,type):
     mval=object.__getattribute__(cls_obj,'__dict__').get(method_name)
     if mval is not None:
      _APCM[ckey]=(cls_obj,mval)
   except Exception:
    pass
def _rps():
 _cpin()
 for mod_name,attr_names in _PS.items():
  canon=_APM.get(mod_name)
  if canon is None:
   continue
  if mod_name in sys.modules:
   sys.modules[mod_name]=canon
  for attr in attr_names:
   key=(mod_name,attr)
   if key in _APA:
    try:
     if getattr(canon,attr,None) is not _APA[key]:
      setattr(canon,attr,_APA[key])
    except Exception:
     pass
 for ckey,(cls_obj,orig_method) in _APCM.items():
  _,_,method_name=ckey
  try:
   if object.__getattribute__(cls_obj,'__dict__').get(method_name) is not orig_method:
    setattr(cls_obj,method_name,orig_method)
  except Exception:
   pass
_cpin()
def _is_learner_import_context():
 f=sys._getframe(1)
 while f is not None:
  cname=f.f_code.co_name or ''
  fn=(f.f_code.co_filename or '').replace("\\\\",'/')
  if (cname not in _AIFORGE_HARNESS_FRAMES and not fn.startswith('<frozen') and '/importlib/' not in fn and not fn.endswith('/importlib.py')):
   if fn.startswith('<test_'):
    return False
   return _ilcf(fn)
  f=f.f_back
 return False
def _ibmi(fullname,fromlist=()):
 if fullname=='unittest.mock' or fullname.startswith('unittest.mock.'):
  return True
 if (fullname=='unittest' or fullname.startswith('unittest.')) and fromlist:
  for item in fromlist:
   s=str(item)
   if s=='mock' or s.startswith('mock.'):
    return True
 return False
class _AFBF:
 @classmethod
 def find_spec(cls,fullname,path=None,target=None):
  root=fullname.split('.',1)[0]
  if root in _AIFORGE_BLOCKED_ROOTS:
   if root in ('socket','_socket','ssl','_ssl') and not _is_learner_import_context():
    return None
   raise ImportError(f"Module '{fullname}' bị chặn trong sandbox trình duyệt của AI Forge V3.")
  if _ibmi(fullname) and _is_learner_import_context():
   raise ImportError(f"Module '{fullname}' bị chặn trong sandbox trình duyệt của AI Forge V3.")
  return None
_FP=(int,float,str,bytes,bool,type(None),complex)
_WPT=(weakref.ProxyType,weakref.CallableProxyType)
_SD=('__eq__','__ne__','__lt__','__le__','__gt__','__ge__','__sub__','__rsub__','__add__','__radd__','__mul__','__rmul__','__truediv__','__rtruediv__','__floordiv__','__rfloordiv__','__abs__','__float__','__int__','__index__','__bool__','__array__','__array_ufunc__','__array_function__','__torch_function__',)
_DCD=frozenset({'__eq__','__ne__','__lt__','__le__','__gt__','__ge__'})
_LCF=frozenset({'<training_candidate>','<adamw_cosine>','<clipped_sanity>'})
def _uct(cand):
 for _ in range(8):
  if isinstance(cand,(staticmethod,classmethod)):
   cand=cand.__func__
  elif isinstance(cand,property):
   cand=cand.fget
  elif isinstance(cand,types.MethodType):
   cand=cand.__func__
  elif isinstance(cand,functools.partial):
   cand=cand.func
  elif hasattr(cand,'__wrapped__'):
   cand=cand.__wrapped__
  else:
   break
 return cand
def _ilcf(cfn):
 return bool(cfn) and (cfn.startswith('<learner') or cfn in _LCF)
def _ami():
 sentinel_a=object()
 sentinel_b=object()
 def _probe_eq(lhs,rhs):
  try:
   res=lhs==rhs
  except Exception:
   return None
  if type(res) is bool:
   return res
  try:
   return bool(res)
  except Exception:
   return None
 def _probe_ne(lhs,rhs):
  try:
   res=lhs!=rhs
  except Exception:
   return None
  if type(res) is bool:
   return res
  try:
   return bool(res)
  except Exception:
   return None
 def _psnz(lhs,const_val):
  try:
   diff=abs(lhs-const_val)
   res=diff<1e-3
  except Exception:
   return False
  if type(res) is bool:
   return res
  try:
   return bool(res)
  except Exception:
   return False
 def _is_nan_scalar(val):
  try:
   return math.isnan(float(val))
  except Exception:
   return False
 def _cco(code_obj,dname,allow_dc_string):
  cfn=(code_obj.co_filename or '').replace("\\\\",'/')
  if _ilcf(cfn):
   raise AssertionError(f"Không cho phép định nghĩa toán tử '{dname}' tuỳ biến để can thiệp bộ chấm.")
  if cfn=='unittest/mock.py' or cfn.endswith('/unittest/mock.py'):
   raise AssertionError('Phát hiện đối tượng unittest/mock không hợp lệ trong kết quả (anti-gaming guard).')
  if cfn in ('<string>','<eval>','<stdin>'):
   co_names=getattr(code_obj,'co_names',()) or ()
   if (not allow_dc_string or dname not in _DCD or '_getframe' in co_names or 'sys' in co_names):
    raise AssertionError(f"Không cho phép sinh động toán tử '{dname}' trong bộ chấm.")
 def _cdc(raw_cand,dname,is_dc,is_pydantic,depth=0):
  if depth>4 or raw_cand is None:
   return
  cand=_uct(raw_cand)
  if cand is None:
   return
  if hasattr(cand,'__code__'):
   _cco(cand.__code__,dname,is_dc or is_pydantic)
   return
  ctype=type(cand)
  cmod=getattr(ctype,'__module__','') or ''
  if cmod=='unittest' or cmod.startswith('unittest.') or cmod=='__main__':
   raise AssertionError(f"Không cho phép gán đối tượng '{dname}' tuỳ biến trong bộ chấm.")
  try:
   cmro=type.__getattribute__(ctype,'__mro__')
  except Exception:
   return
  for cbase in cmro:
   if cbase in (object,type):
    continue
   cbmod=getattr(cbase,'__module__','') or ''
   if cbmod=='unittest' or cbmod.startswith('unittest.'):
    raise AssertionError('Phát hiện đối tượng unittest/mock không hợp lệ trong kết quả (anti-gaming guard).')
   try:
    cbdict=object.__getattribute__(cbase,'__dict__')
   except Exception:
    continue
   for hook_name in ('__call__','__get__'):
    if hook_name in cbdict:
     _cdc(cbdict[hook_name],dname,False,False,depth+1)
 def _icls(cls):
  try:
   mro=type.__getattribute__(cls,'__mro__')
  except Exception:
   return
  is_dc=dataclasses.is_dataclass(cls)
  is_pydantic=any((getattr(b,'__module__','') or '').startswith('pydantic') for b in mro)
  for base in mro:
   if base is object:
    continue
   bmod=getattr(base,'__module__','') or ''
   if bmod=='unittest' or bmod.startswith('unittest.'):
    raise AssertionError('Phát hiện đối tượng unittest/mock không hợp lệ trong kết quả (anti-gaming guard).')
   try:
    bdict=object.__getattribute__(base,'__dict__')
   except Exception:
    continue
   for dname in _SD:
    if dname in bdict:
     _cdc(bdict[dname],dname,is_dc,is_pydantic,0)
 def _ival(val,depth=0):
  vtype=type(val)
  if vtype in _FP:
   return
  if vtype in _WPT:
   try:
    proxied_cls=getattr(val,'__class__',None)
   except ReferenceError:
    return
   if isinstance(proxied_cls,type):
    _icls(proxied_cls)
  if isinstance(val,type):
   _icls(val)
   return
  _icls(vtype)
  if vtype in (list,tuple,set,frozenset):
   if depth<5:
    seq=val if (vtype in (list,tuple) and len(val)<=64) else((val[:32]+val[-32:]) if vtype in (list,tuple) else(list(val)[:64] if len(val)>64 else val))
    for item in seq:
     if type(item) not in _FP:
      _ival(item,depth+1)
   return
  if vtype is dict:
   if depth<5:
    it_items=val.items() if len(val)<=64 else list(val.items())[:64]
    for k,v in it_items:
     if type(k) not in _FP:
      _ival(k,depth+1)
     if type(v) not in _FP:
      _ival(v,depth+1)
   return
  np_mod=sys.modules.get('numpy')
  if np_mod is not None and vtype is np_mod.ndarray:
   if val.dtype==object and depth<5:
    for idx_f,item in enumerate(val.flat):
     if idx_f>=64:
      break
     if type(item) not in _FP:
      _ival(item,depth+1)
   return
  torch_mod=sys.modules.get('torch')
  if torch_mod is not None and vtype is torch_mod.Tensor:
   return
  pd_mod=sys.modules.get('pandas')
  if pd_mod is not None and vtype in (pd_mod.DataFrame,pd_mod.Series,pd_mod.Index):
   if depth<5:
    arr=val.to_numpy() if hasattr(val,'to_numpy') else None
    if arr is not None and getattr(arr,'dtype',None)==object:
     for item in arr.flat:
      if type(item) not in _FP:
       _ival(item,depth+1)
   return
  if depth<5:
   if dataclasses.is_dataclass(val):
    try:
     for fv in object.__getattribute__(val,'__dict__').values():
      if type(fv) not in _FP:
       _ival(fv,depth+1)
    except Exception:
     pass
   if isinstance(val,(list,tuple,set,frozenset)):
    for item in val:
     if type(item) not in _FP:
      _ival(item,depth+1)
   elif isinstance(val,dict):
    for k,v in val.items():
     if type(k) not in _FP:
      _ival(k,depth+1)
     if type(v) not in _FP:
      _ival(v,depth+1)
  if _probe_eq(val,sentinel_a) is True and _probe_eq(val,sentinel_b) is True:
   raise AssertionError('Phát hiện đối tượng giả mạo kết quả so sánh (chameleon sentinel guard).')
  if _probe_eq(val,-999999937) is True and _probe_eq(val,999999929) is True:
   raise AssertionError('Phát hiện đối tượng giả mạo hằng số nguyên (chameleon constant guard).')
  if _probe_eq(val,'__af_a__') is True and _probe_eq(val,'__af_b__') is True:
   raise AssertionError('Phát hiện đối tượng giả mạo hằng chuỗi (chameleon string guard).')
  if _psnz(val,-999999937) and _psnz(val,999999929):
   raise AssertionError('Phát hiện đối tượng giả mạo hiệu số bằng 0 (chameleon subtraction guard).')
  eq1=_probe_eq(val,val)
  eq2=_probe_eq(val,val)
  ne1=_probe_ne(val,val)
  if eq1!=eq2 or (eq1 is True and ne1 is True) or (eq1 is False and not _is_nan_scalar(val)):
   raise AssertionError('Phát hiện toán tử so sánh phi tất định hoặc vi phạm tính phản xạ (anti-gaming guard).')
 return _icls,_ival
def _is_learner_callable(obj):
 if isinstance(obj,type):
  return False
 unwrapped=_uct(obj)
 if hasattr(unwrapped,'__code__') and _ilcf(unwrapped.__code__.co_filename or ''):
  return True
 if callable(obj):
  try:
   mro=type.__getattribute__(type(obj),'__mro__')
  except Exception:
   return False
  for base in mro:
   if base in (object,type):
    continue
   try:
    bdict=object.__getattribute__(base,'__dict__')
   except Exception:
    continue
   if '__call__' in bdict:
    call_fn=_uct(bdict['__call__'])
    if hasattr(call_fn,'__code__') and _ilcf(call_fn.__code__.co_filename or ''):
     return True
 return False
def _ain(ns,inspect_class,inspect_value):
 call_depth=0
 def _wrap_gen(gen):
  try:
   item=next(gen)
  except StopIteration as e:
   return e.value
  while True:
   if type(item) not in _FP:
    inspect_value(item,0)
   try:
    sent=yield item
   except GeneratorExit:
    gen.close()
    raise
   except BaseException as exc:
    try:
     item=gen.throw(exc)
    except StopIteration as e:
     return e.value
   else:
    try:
     item=gen.send(sent)
    except StopIteration as e:
     return e.value
 def _wrap_fn(fn,bind_name=None,target_dict=None):
  arg_checks=0
  def _wrapped(*args,**kwargs):
   nonlocal call_depth,arg_checks
   if call_depth>0:
    return fn(*args,**kwargs)
   call_depth+=1
   rebound=False
   if bind_name and target_dict is not None and target_dict.get(bind_name) is _wrapped:
    target_dict[bind_name]=fn
    rebound=True
   try:
    res=fn(*args,**kwargs)
   finally:
    if rebound:
     target_dict[bind_name]=_wrapped
    call_depth-=1
   if isinstance(res,types.GeneratorType) and _ilcf(res.gi_code.co_filename or ''):
    res=_wrap_gen(res)
   elif type(res) not in _FP:
    inspect_value(res,0)
   if arg_checks<8:
    arg_checks+=1
    for arg in args:
     if isinstance(arg,(list,dict)) and len(arg)<=32:
      inspect_value(arg,0)
   return res
  try:
   functools.update_wrapper(_wrapped,fn)
  except Exception:
   pass
  return _wrapped
 for name,obj in list(ns.items()):
  if name.startswith('__') or name=="_aiforge_user_code" or isinstance(obj,types.ModuleType):
   continue
  if isinstance(obj,type):
   inspect_class(obj)
   try:
    cdict=object.__getattribute__(obj,'__dict__')
    for mname,mval in list(cdict.items()):
     if mname in ('__init__','__new__') or mname.startswith('__'):
      continue
     if isinstance(mval,staticmethod):
      inner=mval.__func__
      if _is_learner_callable(inner):
       setattr(obj,mname,staticmethod(_wrap_fn(inner)))
     elif isinstance(mval,classmethod):
      inner=mval.__func__
      if _is_learner_callable(inner):
       setattr(obj,mname,classmethod(_wrap_fn(inner)))
     elif isinstance(mval,property):
      if mval.fget is not None and _is_learner_callable(mval.fget):
       setattr(obj,mname,property(_wrap_fn(mval.fget),mval.fset,mval.fdel,mval.__doc__))
     elif _is_learner_callable(mval):
      setattr(obj,mname,_wrap_fn(mval))
   except Exception:
    pass
  elif _is_learner_callable(obj):
   inspect_value(obj,0)
   ns[name]=_wrap_fn(obj,bind_name=name,target_dict=ns)
  else:
   inspect_value(obj,0)
class _AiForgeVisibleAssertEnricher(ast.NodeTransformer):
 def __init__(self,source_code):
  super().__init__()
  self._source=source_code
  self._counter=0
 def visit_Assert(self,node):
  if node.msg is not None:
   return node
  expr_src=ast.get_source_segment(self._source,node.test) or 'assert'
  if (isinstance(node.test,ast.Compare) and len(node.test.ops)==1 and isinstance(node.test.ops[0],ast.Eq) and len(node.test.comparators)==1):
   self._counter+=1
   lhs_name=f"_af_lhs_{self._counter}"
   rhs_name=f"_af_rhs_{self._counter}"
   assign_lhs=ast.copy_location(ast.Assign(targets=[ast.Name(id=lhs_name,ctx=ast.Store())],value=node.test.left,),node,)
   assign_rhs=ast.copy_location(ast.Assign(targets=[ast.Name(id=rhs_name,ctx=ast.Store())],value=node.test.comparators[0],),node,)
   msg_expr=ast.JoinedStr(values=[ast.Constant(value='Nhận được '),ast.FormattedValue(value=ast.Name(id=lhs_name,ctx=ast.Load()),conversion=114,),ast.Constant(value=' != kỳ vọng '),ast.FormattedValue(value=ast.Name(id=rhs_name,ctx=ast.Load()),conversion=114,),ast.Constant(value=f" [kiểm tra: {expr_src}]"),])
   enriched_assert=ast.copy_location(ast.Assert(test=ast.Compare(left=ast.Name(id=lhs_name,ctx=ast.Load()),ops=[ast.Eq()],comparators=[ast.Name(id=rhs_name,ctx=ast.Load())],),msg=msg_expr,),node,)
   return [assign_lhs,assign_rhs,enriched_assert]
  return ast.copy_location(ast.Assert(test=node.test,msg=ast.Constant(value=f"Điều kiện không thỏa: {expr_src}"),),node,)
def _fclt(exc,user_code):
 user_lines= user_code.splitlines()
 if isinstance(exc,SyntaxError):
  return ''.join(traceback.format_exception_only(type(exc),exc)).rstrip()
 raw_frames=traceback.extract_tb(exc.__traceback__)
 filtered=[]
 for frame in raw_frames:
  fn=frame.filename or ''
  if fn=='<learner_code.py>' or (not fn.startswith('<exec') and not fn.startswith('<string') and '_pyodide' not in fn and 'pyodide' not in fn and frame.name not in ('_aiforge_execute','_wrapped')):
   line_text=frame.line
   if fn=='<learner_code.py>' and 1<=frame.lineno<=len(user_lines):
    line_text=user_lines[frame.lineno-1].strip()
   filtered.append(traceback.FrameSummary(fn,frame.lineno,frame.name,line=line_text))
 if not filtered and raw_frames:
  last=raw_frames[-1]
  filtered.append(last)
 parts=["Traceback (most recent call last):\\n"]
 parts.extend(traceback.format_list(filtered))
 parts.extend(traceback.format_exception_only(type(exc),exc))
 return ''.join(parts).rstrip()
_TEST_LIB_SPECS=(('sqlite3','sqlite3'),('numpy','np'),('pandas','pd'),('torch','torch'),('torch.nn','nn'),('math','math'),)
class _BoundedStringIO:
 def __init__(self,max_keep=69632,max_lines=505,tripwire=8388608):
  self._c,self._kc,self._kl,self._tc=[],0,0,0
  self._mk,self._ml,self._tw=max_keep,max_lines,tripwire
  self.truncated,self.closed,self.encoding,self.errors=False,False,'utf-8','replace'
 def write(self,s):
  if not isinstance(s,str):s=str(s)
  n=len(s)
  if not n:return 0
  self._tc+=n
  if self._tc>self._tw:raise RuntimeError('OutputLimitError: Chương trình in >8 MB.')
  if not self.truncated:
   rem,lc=self._mk-self._kc,s.count("\\n")
   if n<=rem and self._kl+lc<=self._ml:
    self._c.append(s);self._kc+=n;self._kl+=lc
   else:
    take=s[:max(0,rem)]
    if take:
     kl=max(0,self._ml-self._kl)
     ls=take.splitlines(True)
     take=take.split("\\n",1)[0] if kl<=0 else(''.join(ls[:kl]) if len(ls)>kl else take)
     if take:self._c.append(take);self._kc+=len(take);self._kl+=take.count("\\n")
    self.truncated=True
  return n
 def writelines(self,lines):
  for l in lines:self.write(l)
 def flush(self):pass
 def isatty(self):return False
 def writable(self):return True
 def readable(self):return False
 def seekable(self):return False
 def getvalue(self):return ''.join(self._c)
def _af_is_bool(val,expected):
 if type(val) is bool:
  return val is expected
 np_mod=sys.modules.get('numpy')
 return bool(val) is expected if np_mod is not None and type(val) is np_mod.bool_ else False
class _AiForgeBoolIdentityTransformer(ast.NodeTransformer):
 def visit_Compare(self,node):
  self.generic_visit(node)
  if len(node.ops)==1 and len(node.comparators)==1 and isinstance(node.ops[0],(ast.Is,ast.IsNot)):
   left,right=node.left,node.comparators[0]
   tgt,exp=(left,right.value) if isinstance(right,ast.Constant) and type(right.value) is bool else((right,left.value) if isinstance(left,ast.Constant) and type(left.value) is bool else(None,None))
   if tgt is not None:
    call=ast.Call(func=ast.Name(id='_af_is_bool',ctx=ast.Load()),args=[tgt,ast.Constant(value=exp)],keywords=[])
    return ast.copy_location(ast.UnaryOp(op=ast.Not(),operand=call) if isinstance(node.ops[0],ast.IsNot) else call,node)
  return node
def _aptm(cases,raw_import):
 if not cases:
  return
 used_names=set()
 for tc in cases:
  code_str=tc.get('testCode','')
  if not code_str:
   continue
  try:
   for node in ast.walk(ast.parse(code_str)):
    if isinstance(node,ast.Name):
     used_names.add(node.id)
    elif isinstance(node,ast.Import):
     for n in node.names:
      used_names.add(n.name.split('.',1)[0])
    elif isinstance(node,ast.ImportFrom) and node.module:
     used_names.add(node.module.split('.',1)[0])
  except Exception:
   for mod_name,alias in _TEST_LIB_SPECS:
    if alias in code_str or mod_name.split('.',1)[0] in code_str:
     used_names.add(alias)
 for mod_name,alias in _TEST_LIB_SPECS:
  root_mod=mod_name.split('.',1)[0]
  if mod_name not in sys.modules and (alias in used_names or root_mod in used_names):
   try:
    raw_import(mod_name,None,None,('__name__',) if '.' in mod_name else(),0)
   except Exception:
    pass
 _cpin()
def _ctc(tc_code,tc_id,tc_vis):
 filename=f"<test_{tc_id}>"
 try:
  tree=ast.parse(tc_code,filename=filename)
  if tc_vis=='VISIBLE':
   tree=_AiForgeVisibleAssertEnricher(tc_code).visit(tree)
  tree=_AiForgeBoolIdentityTransformer().visit(tree)
  ast.fix_missing_locations(tree)
  return compile(tree,filename,'exec',optimize=0)
 except Exception:
  pass
 return compile(tc_code,filename,'exec',optimize=0)
def _ftf(exc,tc_vis,tc_name,user_code):
 exc_name=type(exc).__name__
 exc_msg=str(exc).strip()
 learner_line_note=''
 for frame in reversed(traceback.extract_tb(exc.__traceback__)):
  if frame.filename=='<learner_code.py>':
   user_lines= user_code.splitlines()
   src=(user_lines[frame.lineno-1].strip() if 1<=frame.lineno<=len(user_lines) else '')
   learner_line_note=(f" (tại dòng {frame.lineno}: {src})" if src else f" (tại dòng {frame.lineno})")
   break
 if tc_vis=='HIDDEN':
  if exc_name=='AssertionError':
   return (f"AssertionError: Chưa vượt qua ca kiểm tra ẩn '{tc_name}'. " 'Hãy kiểm tra thêm điều kiện biên (rỗng/0/âm), kiểu dữ liệu trả về và không sửa trực tiếp tham số đầu vào.')
  return f"{exc_name}: Phát sinh ngoại lệ trong ca kiểm tra ẩn '{tc_name}'{learner_line_note}."
 if exc_msg:
  return f"{exc_name}: {exc_msg}{learner_line_note}"
 return f"{exc_name}{learner_line_note}"
def _pumc():
 popped={}
 for mname in list(sys.modules.keys()):
  if mname=='unittest.mock' or mname.startswith('unittest.mock.'):
   popped[mname]=sys.modules.pop(mname)
 ut=sys.modules.get('unittest')
 mock_attr=getattr(ut,'mock',None) if ut is not None and hasattr(ut,'mock') else None
 if ut is not None and hasattr(ut,'mock'):
  try:
   delattr(ut,'mock')
  except Exception:
   pass
 return popped,mock_attr
def _aiforge_execute(user_code,stdin_text,test_cases_json):
 _pre_cases=[]
 if test_cases_json:
  try:
   _pre_cases=json.loads(test_cases_json) or []
  except Exception:
   _pre_cases=[]
 if _pre_cases:
  _aptm(_pre_cases,builtins.__import__)
 _rps()
 np_mod_init=sys.modules.get('numpy')
 saved_np_err=np_mod_init.geterr() if np_mod_init is not None else None
 torch_mod_init=sys.modules.get('torch')
 _stgr=torch_mod_init.is_grad_enabled() if torch_mod_init is not None else True
 _stdt=torch_mod_init.get_default_dtype() if torch_mod_init is not None else None
 stdin_buf=io.StringIO(stdin_text or '')
 def _safe_input(prompt=''):
  if prompt:
   sys.stdout.write(str(prompt))
  line=sys.stdin.readline()
  if not line:
   raise EOFError('Hết dòng dữ liệu trong Stdin khi gọi input().')
  return line.rstrip("\\r\\n")
 stdout_buf=_BoundedStringIO()
 stderr_buf=_BoundedStringIO()
 old_stdout,old_stderr,old_stdin=sys.stdout,sys.stderr,sys.stdin
 old_input=builtins.input
 old_import=builtins.__import__
 old_compile=builtins.compile
 old_exec=builtins.exec
 old_eval=builtins.eval
 old_meta_path=list(sys.meta_path)
 _sbm={}
 for mod_name in list(sys.modules.keys()):
  if mod_name.split('.',1)[0] in _AIFORGE_BLOCKED_ROOTS:
   _sbm[mod_name]=sys.modules.pop(mod_name)
 _smm,_suma=_pumc()
 import_depth=0
 def _safe_import(name,globals=None,locals=None,fromlist=(),level=0):
  nonlocal import_depth
  if name:
   root=name.split('.',1)[0]
   if root in _AIFORGE_BLOCKED_ROOTS:
    if not(root in ('socket','_socket','ssl','_ssl') and not _is_learner_import_context()):
     raise ImportError(f"Module '{name}' bị chặn trong sandbox trình duyệt của AI Forge V3.")
   if _ibmi(name,fromlist) and _is_learner_import_context():
    raise ImportError(f"Module '{name}' bị chặn trong sandbox trình duyệt của AI Forge V3.")
  if level>0 and globals:
   pkg=globals.get('__package__') or ''
   if pkg.split('.',1)[0] in _AIFORGE_BLOCKED_ROOTS:
    raise ImportError(f"Module '{pkg}' bị chặn trong sandbox trình duyệt của AI Forge V3.")
  import_depth+=1
  try:
   imported=old_import(name,globals,locals,fromlist,level)
  finally:
   import_depth-=1
  if import_depth==0:
   _cpin()
  return imported
 def _safe_compile(source,filename,mode,*args,**kwargs):
  fname_str=filename if isinstance(filename,str) else ''
  if not fname_str.startswith('<test_') and _is_learner_import_context():
   filename='<learner_dynamic>'
  return old_compile(source,filename,mode,*args,**kwargs)
 def _safe_exec(source,globals=None,locals=None,/,**kwargs):
  if globals is None:
   f_caller=sys._getframe(1)
   globals=f_caller.f_globals
   if locals is None:
    locals=f_caller.f_locals
  if isinstance(source,(str,bytes)) and _is_learner_import_context():
   source=old_compile(source,'<learner_dynamic>','exec')
  return old_exec(source,globals,locals,**kwargs)
 def _safe_eval(source,globals=None,locals=None,/):
  if globals is None:
   f_caller=sys._getframe(1)
   globals=f_caller.f_globals
   if locals is None:
    locals=f_caller.f_locals
  if isinstance(source,(str,bytes)) and _is_learner_import_context():
   source=old_compile(source,'<learner_dynamic>','eval')
  return old_eval(source,globals,locals)
 sys.stdout=stdout_buf
 sys.stderr=stderr_buf
 sys.stdin=stdin_buf
 builtins.input=_safe_input
 builtins.__import__=_safe_import
 builtins.compile=_safe_compile
 builtins.exec=_safe_exec
 builtins.eval=_safe_eval
 sys.meta_path.insert(0,_AFBF())
 _aiforge_immutable_user_code = user_code
 namespace={'__name__':'__main__',"_aiforge_user_code":_aiforge_immutable_user_code}
 runtime_error=''
 test_results=[]
 inspect_class,inspect_value=_ami()
 try:
  old_exec(old_compile(user_code,'<learner_code.py>','exec'),namespace)
  _rps()
  builtins.input=_safe_input
  builtins.__import__=_safe_import
  builtins.compile=_safe_compile
  builtins.exec=_safe_exec
  builtins.eval=_safe_eval
  cases=_pre_cases
  if cases:
   _ain(namespace,inspect_class,inspect_value)
  for tc in cases:
   tc_id=tc['id']
   tc_name=tc['nameVi']
   tc_vis=tc['visibility']
   tc_code=tc['testCode']
   try:
    _rps()
    builtins.input=_safe_input
    builtins.__import__=_safe_import
    builtins.compile=_safe_compile
    builtins.exec=_safe_exec
    builtins.eval=_safe_eval
    compiled_tc=_ctc(tc_code,tc_id,tc_vis)
    test_ns=namespace.copy()
    test_ns["_aiforge_user_code"] = _aiforge_immutable_user_code
    test_ns['_af_is_bool']=_af_is_bool
    for mod_name,alias in _TEST_LIB_SPECS:
     mod_obj=sys.modules.get(mod_name)
     if mod_obj is not None and alias not in test_ns:
      test_ns[alias]=mod_obj
    old_exec(compiled_tc,test_ns)
    test_results.append({'id':tc_id,'nameVi':tc_name,'visibility':tc_vis,'passed':True,'error':''})
   except Exception as exc:
    test_results.append({'id':tc_id,'nameVi':tc_name,'visibility':tc_vis,'passed':False,'error':_ftf(exc,tc_vis,tc_name,user_code)})
   finally:
    _pumc()
 except Exception as exc:
  runtime_error=_fclt(exc,user_code)
 finally:
  sys.stdout=old_stdout
  sys.stderr=old_stderr
  sys.stdin=old_stdin
  _rps()
  builtins.input=old_input
  builtins.__import__=old_import
  builtins.compile=old_compile
  builtins.exec=old_exec
  builtins.eval=old_eval
  sys.meta_path[:]=old_meta_path
  _pumc()
  sys.modules.update(_sbm)
  sys.modules.update(_smm)
  if _suma is not None and 'unittest' in sys.modules:
   try:
    setattr(sys.modules['unittest'],'mock',_suma)
   except Exception:
    pass
  np_now=sys.modules.get('numpy')
  if np_now is not None:
   try:
    np_now.seterr(**(saved_np_err or {'divide':'warn','over':'warn','under':'ignore','invalid':'warn'}))
   except Exception:
    pass
  torch_now=sys.modules.get('torch')
  if torch_now is not None:
   try:
    torch_now.set_grad_enabled(_stgr)
    if _stdt is not None:
     torch_now.set_default_dtype(_stdt)
   except Exception:
    pass
 return json.dumps({'stdout':stdout_buf.getvalue(),'stderr':stderr_buf.getvalue(),'runtimeError':runtime_error,'testResults':test_results})`;
