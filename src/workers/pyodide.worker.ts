/// <reference lib="webworker" />
import { capOutputText, translatePythonErrorToVi } from '../lib/code-runner/errorHints';
import {
  HARNESS_PYTHON,
  inferPyodidePackages,
  stripPythonStringsAndComments,
} from '../lib/code-runner/pyodideHarness';
import pyodidePackages from '../lib/code-runner/pyodidePackages.json';

const pyodidePath = '/pyodide/';
const MAX_TEST_ERROR_BYTES = 4 * 1024;
const MAX_TEST_ERROR_LINES = 40;

export const LOCKED_WORKER_GLOBALS = [
  'XMLHttpRequest',
  'WebSocket',
  'EventSource',
  'WebTransport',
  'BroadcastChannel',
  'indexedDB',
  'caches',
] as const;

interface WorkerRunPayload {
  id: string;
  type: 'RUN';
  code: string;
  stdin?: string;
  requiredPackages?: string[];
  testCases?: Array<{
    id: string;
    nameVi: string;
    visibility: 'VISIBLE' | 'HIDDEN';
    testCode: string;
  }>;
}

interface WorkerInitPayload {
  id: string;
  type: 'INIT';
}

type WorkerIncoming = WorkerRunPayload | WorkerInitPayload;

interface PyodideInstance {
  loadPackage: (
    pkgs: string[],
    options: { checkIntegrity: boolean },
  ) => Promise<unknown>;
  loadedPackages: Record<string, string>;
  setStdin?: (options: { stdin?: () => undefined; autoEOF?: boolean }) => void;
  globals: {
    set: (name: string, value: unknown) => void;
    get: (name: string) => unknown;
    delete?: (name: string) => void;
  };
  runPythonAsync: (code: string) => Promise<unknown>;
}

class NonFatalWorkerPackageError extends Error {
  public readonly fatal = false;
}

let pyodidePromise: Promise<PyodideInstance> | null = null;
let sandboxHardened = false;
let allowTrustedPackageLoad = false;

export function lockDownLearnerEnvironmentOnScope(
  targetGlobal: Record<string, unknown> = globalThis as unknown as Record<string, unknown>,
  originHref: string = typeof self !== 'undefined' && self.location ? self.location.href : 'http://127.0.0.1:3000/',
  isTrustedLoadAllowed: () => boolean = () => allowTrustedPackageLoad,
): void {
  const rawFetch = targetGlobal.fetch as typeof fetch | undefined;
  const originalFetch = typeof rawFetch === 'function' ? rawFetch.bind(targetGlobal) : undefined;
  const baseOrigin = new URL(originHref).origin;

  try {
    Object.defineProperty(targetGlobal, 'fetch', {
      value: (...args: Parameters<typeof fetch>) => {
        if (isTrustedLoadAllowed() && originalFetch) {
          const input = args[0];
          const rawUrl = input instanceof Request ? input.url : String(input);
          const url = new URL(rawUrl, originHref);
          if (url.origin === baseOrigin && url.pathname.startsWith(pyodidePath)) {
            return originalFetch(...args);
          }
        }
        throw new Error('Sandbox đã khóa fetch trong trình thực thi Python trình duyệt.');
      },
      writable: false,
      configurable: false,
    });
  } catch {
    // Ignore if environment already marked fetch non-configurable
  }

  for (const name of LOCKED_WORKER_GLOBALS) {
    try {
      Object.defineProperty(targetGlobal, name, {
        value: undefined,
        writable: false,
        configurable: false,
      });
    } catch {
      // Best-effort worker lockdown
    }
  }
}

function lockDownLearnerEnvironment(): void {
  if (sandboxHardened) return;
  sandboxHardened = true;
  lockDownLearnerEnvironmentOnScope();
}

async function getPyodideRuntime(): Promise<PyodideInstance> {
  if (!pyodidePromise) {
    pyodidePromise = (async () => {
      const baseUrl = new URL(pyodidePath, self.location.origin).href;
      const pyodideUrl = new URL('pyodide.mjs', baseUrl).href;
      const mod = (await import(/* webpackIgnore: true */ pyodideUrl)) as {
        loadPyodide: (opts: { indexURL: string; packageBaseUrl: string }) => Promise<PyodideInstance>;
      };
      const instance = await mod.loadPyodide({ indexURL: baseUrl, packageBaseUrl: baseUrl });
      // Ensure low-level Emscripten fd 0 never calls prompt() or blocks on unexpected raw reads
      instance.setStdin?.({ stdin: () => undefined, autoEOF: true });
      return instance;
    })().catch((err) => {
      // Clear failed boot promise so transient asset failures never poison the reference permanently
      pyodidePromise = null;
      throw err;
    });
  }
  return pyodidePromise;
}

async function loadLearnerPackages(pyodide: PyodideInstance, requested: string[]): Promise<void> {
  const unsupported = requested.filter((name) => !pyodidePackages.includes(name));
  if (unsupported.length > 0) {
    throw new NonFatalWorkerPackageError(
      `Chưa hỗ trợ gói trình duyệt: ${unsupported.join(', ')}.`,
    );
  }
  const missing = requested.filter((name) => !Object.hasOwn(pyodide.loadedPackages, name));
  if (missing.length === 0) return;

  allowTrustedPackageLoad = true;
  try {
    await pyodide.loadPackage(missing, { checkIntegrity: true });
    if (missing.some((name) => !Object.hasOwn(pyodide.loadedPackages, name))) {
      throw new Error('Pyodide chưa tải đủ gói.');
    }
  } catch (error) {
    throw new Error(
      `Không tải được gói Pyodide cục bộ (${missing.join(', ')}). ` +
        'Hãy chạy npm.cmd run sync:assets, khởi động lại ứng dụng và thử lại.',
      { cause: error },
    );
  } finally {
    allowTrustedPackageLoad = false;
  }
}

function inferTestSymbolPackages(
  testCases?: ReadonlyArray<{ testCode: string }>,
): string[] {
  if (!testCases || testCases.length === 0) return [];
  const detected = new Set<string>();
  for (const tc of testCases) {
    if (!tc?.testCode) continue;
    const stripped = stripPythonStringsAndComments(tc.testCode);
    if (/\b(?:numpy|np)\s*\./.test(stripped) && pyodidePackages.includes('numpy')) {
      detected.add('numpy');
    }
    if (/\bsqlite3\s*\./.test(stripped) && pyodidePackages.includes('sqlite3')) {
      detected.add('sqlite3');
    }
  }
  return Array.from(detected);
}

const AST_IMPORT_DETECTOR_PYTHON = `
import ast as _af_ast, json as _af_json
def _aiforge_detect_ast_packages(code_src, tests_json, allowed_json):
    allowed = set(_af_json.loads(allowed_json))
    alias_map = {"np": "numpy", "numpy": "numpy", "sqlite3": "sqlite3"}
    found = []
    def _add(pkg):
        if pkg in allowed and pkg not in found:
            found.append(pkg)
    test_objs = _af_json.loads(tests_json or "[]")
    snippets = [(code_src or "", False)]
    for tc in test_objs:
        snippets.append((tc.get("testCode") or "", True))
    for src, is_test in snippets:
        try:
            tree = _af_ast.parse(src)
        except Exception:
            continue
        for node in _af_ast.walk(tree):
            if isinstance(node, _af_ast.Import):
                for alias in node.names:
                    root = (alias.name or "").split(".", 1)[0]
                    _add(root)
            elif isinstance(node, _af_ast.ImportFrom) and (node.level or 0) == 0 and node.module:
                root = node.module.split(".", 1)[0]
                _add(root)
            elif is_test and isinstance(node, _af_ast.Attribute) and isinstance(node.value, _af_ast.Name):
                mapped = alias_map.get(node.value.id)
                if mapped:
                    _add(mapped)
    return _af_json.dumps(found)
`;

async function detectRequiredPackages(
  pyodide: PyodideInstance,
  msg: WorkerRunPayload,
): Promise<string[]> {
  const merged = new Set<string>([
    ...(msg.requiredPackages ?? []),
    ...inferPyodidePackages(msg.code, msg.testCases),
    ...inferTestSymbolPackages(msg.testCases),
  ]);
  try {
    await pyodide.runPythonAsync(AST_IMPORT_DETECTOR_PYTHON);
    pyodide.globals.set('_af_detect_code', msg.code);
    pyodide.globals.set('_af_detect_tests', JSON.stringify(msg.testCases ?? []));
    pyodide.globals.set('_af_detect_allowed', JSON.stringify(pyodidePackages));
    try {
      const raw = String(
        await pyodide.runPythonAsync(
          '_aiforge_detect_ast_packages(_af_detect_code, _af_detect_tests, _af_detect_allowed)',
        ),
      );
      for (const pkg of JSON.parse(raw) as string[]) {
        merged.add(pkg);
      }
    } finally {
      pyodide.globals.delete?.('_af_detect_code');
      pyodide.globals.delete?.('_af_detect_tests');
      pyodide.globals.delete?.('_af_detect_allowed');
    }
  } catch {
    // Fallback to string/comment-aware inferPyodidePackages + inferTestSymbolPackages already in `merged`
  }
  return Array.from(merged);
}

if (typeof self !== 'undefined' && typeof self.addEventListener === 'function') {
  self.addEventListener('message', async (event: MessageEvent<WorkerIncoming>) => {
    const msg = event.data;
    if (!msg) return;

    if (msg.type === 'INIT') {
      try {
        await getPyodideRuntime();
        lockDownLearnerEnvironment();
        self.postMessage({ id: msg.id, type: 'READY' });
      } catch (err) {
        self.postMessage({
          id: msg.id,
          type: 'ERROR',
          fatal: true,
          error: err instanceof Error ? err.message : String(err),
        });
      }
      return;
    }

    if (msg.type === 'RUN') {
      const start = performance.now();
      let runtimeReady = false;
      try {
        const pyodide = await getPyodideRuntime();
        runtimeReady = true;
        lockDownLearnerEnvironment();

        const mergedPackages = await detectRequiredPackages(pyodide, msg);
        await loadLearnerPackages(pyodide, mergedPackages);

        await pyodide.runPythonAsync(HARNESS_PYTHON);
        pyodide.globals.set('_af_user_code', msg.code);
        pyodide.globals.set('_af_stdin', msg.stdin ?? '');
        pyodide.globals.set('_af_tests', JSON.stringify(msg.testCases ?? []));

        let rawResultJson: string;
        try {
          rawResultJson = String(
            await pyodide.runPythonAsync('_aiforge_execute(_af_user_code, _af_stdin, _af_tests)'),
          );
        } finally {
          pyodide.globals.delete?.('_af_user_code');
          pyodide.globals.delete?.('_af_stdin');
          pyodide.globals.delete?.('_af_tests');
        }
        const parsed = JSON.parse(rawResultJson) as {
          stdout: string;
          stderr: string;
          runtimeError: string;
          testResults: Array<{
            id: string;
            nameVi: string;
            visibility: 'VISIBLE' | 'HIDDEN';
            passed: boolean;
            error: string;
          }>;
        };

        const cappedStdout = capOutputText(parsed.stdout ?? '');
        const rawStderr = [parsed.stderr, parsed.runtimeError].filter(Boolean).join('\n');
        const cappedStderr = capOutputText(rawStderr);
        const safeTestResults = (parsed.testResults ?? []).map((tc) => ({
          ...tc,
          error: tc.error ? capOutputText(tc.error, MAX_TEST_ERROR_BYTES, MAX_TEST_ERROR_LINES).text : '',
        }));
        const firstFailedTestError = safeTestResults.find((t) => !t.passed)?.error ?? '';
        const errorHint = translatePythonErrorToVi(cappedStderr.text || firstFailedTestError, msg.code);

        self.postMessage({
          id: msg.id,
          type: 'RESULT',
          stdout: cappedStdout.text,
          stderr: cappedStderr.text,
          truncated: cappedStdout.truncated || cappedStderr.truncated,
          testResults: safeTestResults,
          errorHintVi: errorHint?.hintVi ?? null,
          durationMs: Math.round(performance.now() - start),
        });
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        const isNonFatal = err instanceof NonFatalWorkerPackageError;
        self.postMessage({
          id: msg.id,
          type: 'ERROR',
          fatal: isNonFatal ? false : !runtimeReady,
          error: message,
        });
      }
    }
  });
}
