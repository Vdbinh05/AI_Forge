#!/usr/bin/env node
/**
 * Local Python Exercise Verifier for AI Forge V2/V3 (AUD-01 + Boost Hardening).
 * Usage:
 *   npm run verify:exercise -- <exerciseId> <solutionFilePath>
 */

import { createHash, createHmac } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { buildSafePythonEnv, resolvePythonExecutable, spawnSyncWithTreeTimeout } from '../resolve-python.mjs';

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
import ast
import builtins
import contextlib
import dataclasses
import functools
import io
import json
import math
import sys
import types
import weakref

payload = __payload__
user_code = payload["userCode"]
stdin_text = payload.get("stdinDefault", "")
test_cases = payload["testCases"]
mutants = payload.get("negativeMutants", [])

_AIFORGE_HARNESS_FRAMES = frozenset({
    "_is_learner_import_context",
    "_safe_import",
    "_safe_compile",
    "_safe_exec",
    "_safe_eval",
    "find_spec",
    "exec_suite",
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

_AIFORGE_PINNED_MODULES = {}
_AIFORGE_PINNED_ATTRS = {}
_AIFORGE_PINNED_CLS_METHODS = {}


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
            return fn.startswith("<")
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
        if _is_blocked_mock_import(fullname) and _is_learner_import_context():
            raise ImportError(f"Module '{fullname}' bị chặn trong bộ chấm của AI Forge V3.")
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
            raise AssertionError("Phát hiện đối tượng giả mạo kết quả so sánh (chameleon sentinel guard).")
        if _probe_eq(val, -999999937) is True and _probe_eq(val, 999999929) is True:
            raise AssertionError("Phát hiện đối tượng giả mạo hằng số nguyên (chameleon constant guard).")
        if _probe_eq(val, "__af_a__") is True and _probe_eq(val, "__af_b__") is True:
            raise AssertionError("Phát hiện đối tượng giả mạo hằng chuỗi (chameleon string guard).")
        if _probe_sub_near_zero(val, -999999937) and _probe_sub_near_zero(val, 999999929):
            raise AssertionError("Phát hiện đối tượng giả mạo hiệu số bằng 0 (chameleon subtraction guard).")

        eq1 = _probe_eq(val, val)
        eq2 = _probe_eq(val, val)
        ne1 = _probe_ne(val, val)
        if eq1 != eq2 or (eq1 is True and ne1 is True) or (eq1 is False and not _is_nan_scalar(val)):
            raise AssertionError("Phát hiện toán tử so sánh phi tất định hoặc vi phạm tính phản xạ (anti-gaming guard).")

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
        if name.startswith("__") or name in ("input", "_aiforge_user_code") or isinstance(obj, types.ModuleType):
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


_TEST_LIB_SPECS = (
    ("sqlite3", "sqlite3"),
    ("numpy", "np"),
    ("pandas", "pd"),
    ("torch", "torch"),
    ("torch.nn", "nn"),
    ("math", "math"),
)


class _BoundedStringIO:
    def __init__(self, max_keep_chars=69632, max_keep_lines=505, hard_tripwire_chars=8 * 1024 * 1024):
        self._chunks = []
        self._kept_chars = 0
        self._kept_lines = 0
        self._total_chars = 0
        self._max_keep_chars = max_keep_chars
        self._max_keep_lines = max_keep_lines
        self._hard_tripwire = hard_tripwire_chars
        self.truncated = False
        self.closed = False
        self.encoding = "utf-8"
        self.errors = "replace"

    def write(self, s):
        if not isinstance(s, str):
            s = str(s)
        n = len(s)
        if n == 0:
            return 0
        self._total_chars += n
        if self._total_chars > self._hard_tripwire:
            raise RuntimeError(
                "OutputLimitError: Chương trình in quá nhiều dữ liệu (> 8 MB, nghi ngờ vòng lặp in vô hạn) và đã được dừng an toàn."
            )
        if not self.truncated:
            rem = self._max_keep_chars - self._kept_chars
            lc = s.count("\\n")
            if n <= rem and self._kept_lines + lc <= self._max_keep_lines:
                self._chunks.append(s)
                self._kept_chars += n
                self._kept_lines += lc
            else:
                take = s[:max(0, rem)]
                if take:
                    keep_l = max(0, self._max_keep_lines - self._kept_lines)
                    lines = take.splitlines(True)
                    if keep_l <= 0:
                        take = take.split("\\n", 1)[0]
                    elif len(lines) > keep_l:
                        take = "".join(lines[:keep_l])
                    if take:
                        self._chunks.append(take)
                        self._kept_chars += len(take)
                        self._kept_lines += take.count("\\n")
                self.truncated = True
        return n

    def writelines(self, lines):
        for line in lines:
            self.write(line)

    def flush(self):
        pass

    def isatty(self):
        return False

    def writable(self):
        return True

    def readable(self):
        return False

    def seekable(self):
        return False

    def getvalue(self):
        return "".join(self._chunks)


def _af_is_bool(val, expected):
    if type(val) is bool:
        return val is expected
    np_mod = sys.modules.get("numpy")
    if np_mod is not None and type(val) is np_mod.bool_:
        return bool(val) is expected
    return False


class _AiForgeBoolIdentityTransformer(ast.NodeTransformer):
    def visit_Compare(self, node):
        self.generic_visit(node)
        if (
            len(node.ops) == 1
            and len(node.comparators) == 1
            and isinstance(node.ops[0], (ast.Is, ast.IsNot))
        ):
            left, right = node.left, node.comparators[0]
            target_expr = None
            expected_bool = None
            if isinstance(right, ast.Constant) and type(right.value) is bool:
                target_expr = left
                expected_bool = right.value
            elif isinstance(left, ast.Constant) and type(left.value) is bool:
                target_expr = right
                expected_bool = left.value
            if target_expr is not None:
                call = ast.Call(
                    func=ast.Name(id="_af_is_bool", ctx=ast.Load()),
                    args=[target_expr, ast.Constant(value=expected_bool)],
                    keywords=[],
                )
                if isinstance(node.ops[0], ast.IsNot):
                    return ast.copy_location(ast.UnaryOp(op=ast.Not(), operand=call), node)
                return ast.copy_location(call, node)
        return node


def _af_preload_test_modules(cases, old_import):
    if not cases:
        return
    joined = "\\n".join(tc.get("testCode", "") for tc in cases)
    for mod_name, alias in _TEST_LIB_SPECS:
        root = mod_name.split(".", 1)[0]
        if mod_name in sys.modules:
            continue
        if alias in joined or root in joined:
            try:
                old_import(mod_name, None, None, ("__name__",) if "." in mod_name else (), 0)
            except Exception:
                pass
    _capture_pinned_if_new()


def _compile_test_case(tc_code, tc_id):
    filename = f"<test_{tc_id}>"
    try:
        tree = ast.parse(tc_code, filename=filename)
        tree = _AiForgeBoolIdentityTransformer().visit(tree)
        ast.fix_missing_locations(tree)
        return compile(tree, filename, "exec", optimize=0)
    except Exception:
        pass
    return compile(tc_code, filename, "exec", optimize=0)


def exec_suite(code_src):
    _restore_pinned_specs()
    np_mod_init = sys.modules.get("numpy")
    saved_np_err = np_mod_init.geterr() if np_mod_init is not None else None
    torch_mod_init = sys.modules.get("torch")
    saved_torch_grad = torch_mod_init.is_grad_enabled() if torch_mod_init is not None else True
    saved_torch_dtype = torch_mod_init.get_default_dtype() if torch_mod_init is not None else None

    stdin_buf = io.StringIO(stdin_text or "")

    def _mock_in(prompt=""):
        if prompt:
            sys.stdout.write(str(prompt))
        line = sys.stdin.readline()
        if not line:
            raise EOFError("stdin exhausted")
        return line.rstrip("\\r\\n")

    old_import = builtins.__import__
    old_compile = builtins.compile
    old_exec = builtins.exec
    old_eval = builtins.eval
    old_input = builtins.input
    old_stdin = sys.stdin
    old_meta_path = list(sys.meta_path)
    saved_mock_modules, saved_ut_mock_attr = _pop_unittest_mock_cache()

    import_depth = 0

    def _safe_import(name, globals=None, locals=None, fromlist=(), level=0):
        nonlocal import_depth
        if name and _is_blocked_mock_import(name, fromlist) and _is_learner_import_context():
            raise ImportError(f"Module '{name}' bị chặn trong bộ chấm của AI Forge V3.")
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

    builtins.__import__ = _safe_import
    builtins.compile = _safe_compile
    builtins.exec = _safe_exec
    builtins.eval = _safe_eval
    builtins.input = _mock_in
    sys.stdin = stdin_buf
    sys.meta_path.insert(0, _AiForgeBlockedFinder())

    _aiforge_immutable_user_code = code_src
    ns = {"__name__": "__main__", "input": _mock_in, "_aiforge_user_code": _aiforge_immutable_user_code}
    out = _BoundedStringIO()
    err_buf = _BoundedStringIO()
    inspect_class, inspect_value = _af_make_inspector()

    try:
        with contextlib.redirect_stdout(out), contextlib.redirect_stderr(err_buf):
            old_exec(old_compile(code_src, "<learner_solution.py>", "exec", optimize=0), ns)
            _restore_pinned_specs()
            builtins.__import__ = _safe_import
            builtins.compile = _safe_compile
            builtins.exec = _safe_exec
            builtins.eval = _safe_eval
            builtins.input = _mock_in
            _af_preload_test_modules(test_cases, old_import)
            _af_instrument_namespace(ns, inspect_class, inspect_value)
            for tc in test_cases:
                try:
                    _restore_pinned_specs()
                    builtins.__import__ = _safe_import
                    builtins.compile = _safe_compile
                    builtins.exec = _safe_exec
                    builtins.eval = _safe_eval
                    builtins.input = _mock_in
                    test_ns = ns.copy()
                    test_ns["_aiforge_user_code"] = _aiforge_immutable_user_code
                    test_ns["_af_is_bool"] = _af_is_bool
                    for mod_name, alias in _TEST_LIB_SPECS:
                        mod_obj = sys.modules.get(mod_name)
                        if mod_obj is not None and alias not in test_ns:
                            test_ns[alias] = mod_obj
                    old_exec(_compile_test_case(tc["testCode"], tc["id"]), test_ns)
                finally:
                    _pop_unittest_mock_cache()
    finally:
        sys.stdin = old_stdin
        _restore_pinned_specs()
        builtins.__import__ = old_import
        builtins.compile = old_compile
        builtins.exec = old_exec
        builtins.eval = old_eval
        builtins.input = old_input
        sys.meta_path[:] = old_meta_path
        _pop_unittest_mock_cache()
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
    except (SyntaxError, ImportError, ModuleNotFoundError) as bad_mut:
        if isinstance(bad_mut, ImportError) and "bị chặn trong bộ chấm" in str(bad_mut):
            pass
        else:
            print(json.dumps({
                "ok": False,
                "stage": "mutant_broken",
                "error": f"Negative mutant #{idx} failed due to broken syntax/environment ({type(bad_mut).__name__}: {bad_mut}) instead of domain/test rejection"
            }))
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
const payloadPath = path.join(
  os.tmpdir(),
  `aiforge_verify_ex_${process.pid}_${Date.now()}.json`,
);
writeFileSync(
  payloadPath,
  JSON.stringify({
    __driver__: pyDriver,
    userCode: learnerCode,
    stdinDefault: exercise.stdinDefault ?? '',
    testCases: exercise.testCases,
    negativeMutants: exercise.negativeMutants ?? [],
  }),
  'utf8',
);
const bootstrap =
  'import json,pathlib,sys;_p=json.loads(pathlib.Path(sys.argv[1]).read_text(encoding="utf-8"));exec(_p["__driver__"],{"__name__":"__main__","__payload__":_p})';
let res;
try {
  res = spawnSyncWithTreeTimeout(pythonExe, ['-X', 'utf8', '-c', bootstrap, payloadPath], {
    cwd: ROOT,
    env: buildSafePythonEnv(),
    timeout: 60_000,
  });
} finally {
  try {
    unlinkSync(payloadPath);
  } catch {
    // ignore cleanup error
  }
}

if (res.status !== 0) {
  console.error(`Verification FAILED for ${exerciseId}:`);
  console.error(res.error?.message || res.stdout || res.stderr || `Exit ${res.status}`);
  process.exit(res.status ?? 1);
}

const parsed = JSON.parse((res.stdout ?? '').trim());
const normalizedCode = learnerCode.replace(/\r\n?/g, '\n').trim();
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
