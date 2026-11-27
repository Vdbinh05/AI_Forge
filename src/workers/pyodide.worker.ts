/// <reference lib="webworker" />
import { capOutputText, translatePythonErrorToVi } from '../lib/code-runner/errorHints';
import { HARNESS_PYTHON } from '../lib/code-runner/pyodideHarness';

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
  loadPackage: (pkgs: string | string[]) => Promise<void>;
  globals: {
    set: (name: string, value: unknown) => void;
    get: (name: string) => unknown;
    delete?: (name: string) => void;
  };
  runPythonAsync: (code: string) => Promise<unknown>;
}

let pyodidePromise: Promise<PyodideInstance> | null = null;
let sandboxHardened = false;
let allowTrustedPackageLoad = false;

function lockDownLearnerEnvironment(): void {
  if (sandboxHardened) return;
  sandboxHardened = true;

  const originalFetch = globalThis.fetch?.bind(globalThis);

  try {
    Object.defineProperty(globalThis, 'fetch', {
      value: (...args: Parameters<typeof fetch>) => {
        if (allowTrustedPackageLoad && originalFetch) {
          return originalFetch(...args);
        }
        throw new Error('Sandbox đã khóa fetch trong trình thực thi Python trình duyệt.');
      },
      writable: false,
      configurable: false,
    });
  } catch {
    // Ignore if environment marks global immutable
  }

  for (const name of ['XMLHttpRequest', 'WebSocket', 'EventSource', 'indexedDB'] as const) {
    try {
      Object.defineProperty(globalThis, name, {
        value: undefined,
        writable: false,
        configurable: false,
      });
    } catch {
      // Best-effort worker lockdown
    }
  }
}

async function getPyodideRuntime(): Promise<PyodideInstance> {
  if (!pyodidePromise) {
    pyodidePromise = (async () => {
      const origin = self.location?.origin ?? '';
      const pyodideUrl = `${origin}/pyodide/pyodide.mjs`;
      const mod = (await import(/* webpackIgnore: true */ pyodideUrl)) as {
        loadPyodide: (opts: { indexURL: string }) => Promise<PyodideInstance>;
      };
      const pyodide = await mod.loadPyodide({
        indexURL: `${origin}/pyodide/`,
      });
      return pyodide;
    })();
  }
  return pyodidePromise;
}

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
        error: err instanceof Error ? err.message : String(err),
      });
    }
    return;
  }

  if (msg.type === 'RUN') {
    const start = performance.now();
    try {
      const pyodide = await getPyodideRuntime();
      lockDownLearnerEnvironment();

      const pkgs = (msg.requiredPackages ?? []).filter((p) => p === 'numpy' || p === 'sqlite3');
      if (pkgs.length > 0) {
        allowTrustedPackageLoad = true;
        try {
          await pyodide.loadPackage(pkgs);
        } catch {
          // If offline wheel unavailable, let Python execution surface ModuleNotFoundError cleanly
        } finally {
          allowTrustedPackageLoad = false;
        }
      }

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

      const cappedStdout = capOutputText(parsed.stdout);
      const rawStderr = [parsed.stderr, parsed.runtimeError].filter(Boolean).join('\n');
      const cappedStderr = capOutputText(rawStderr);
      const firstFailedTestError = parsed.testResults.find((t) => !t.passed)?.error ?? '';
      const errorHint = translatePythonErrorToVi(rawStderr || firstFailedTestError);

      self.postMessage({
        id: msg.id,
        type: 'RESULT',
        stdout: cappedStdout.text,
        stderr: cappedStderr.text,
        truncated: cappedStdout.truncated || cappedStderr.truncated,
        testResults: parsed.testResults,
        errorHintVi: errorHint?.hintVi ?? null,
        durationMs: Math.round(performance.now() - start),
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      const errorHint = translatePythonErrorToVi(message);
      self.postMessage({
        id: msg.id,
        type: 'RESULT',
        stdout: '',
        stderr: message,
        truncated: false,
        testResults: [],
        errorHintVi: errorHint?.hintVi ?? null,
        durationMs: Math.round(performance.now() - start),
      });
    }
  }
});
