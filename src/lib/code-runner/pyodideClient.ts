import type { TestCase } from '@/types/domain';
import { capOutputText, translatePythonErrorToVi } from '@/lib/code-runner/errorHints';
import { inferPyodidePackages, stripPythonStringsAndComments } from '@/lib/code-runner/pyodideHarness';

export { inferPyodidePackages, stripPythonStringsAndComments };

export interface PythonTestResult {
  id: string;
  nameVi: string;
  visibility: 'VISIBLE' | 'HIDDEN';
  passed: boolean;
  error: string;
}

export interface PythonRunRequest {
  code: string;
  stdin?: string;
  requiredPackages?: string[];
  testCases?: TestCase[];
  timeoutMs?: number;
}

export type PythonRunnerStatus =
  | 'idle'
  | 'loading_runtime'
  | 'running'
  | 'completed'
  | 'timeout'
  | 'stopped'
  | 'error';

export interface PythonRunResult {
  status: PythonRunnerStatus;
  stdout: string;
  stderr: string;
  truncated: boolean;
  testResults: PythonTestResult[];
  passedCount: number;
  totalCount: number;
  allPassed: boolean;
  errorHintVi: string | null;
  durationMs: number;
}

export interface WorkerLike {
  postMessage: (message: unknown) => void;
  terminate: () => void;
  addEventListener: (
    type: 'message' | 'error',
    listener: (ev: { data?: unknown; message?: string }) => void,
  ) => void;
  removeEventListener: (
    type: 'message' | 'error',
    listener: (ev: { data?: unknown; message?: string }) => void,
  ) => void;
}

export const DEFAULT_PYODIDE_TIMEOUT_MS = 5000;

export class PyodideRunnerClient {
  private worker: WorkerLike | null = null;
  private workerFactory: () => WorkerLike;
  private pendingReject: ((reason?: unknown) => void) | null = null;
  private activeTimer: ReturnType<typeof setTimeout> | null = null;
  private activeReqId: string | null = null;
  private runCounter = 0;

  constructor(workerFactory?: () => WorkerLike) {
    this.workerFactory =
      workerFactory ??
      (() =>
        new Worker(new URL('../../workers/pyodide.worker.ts', import.meta.url), {
          type: 'module',
        }));
  }

  private ensureWorker(): WorkerLike {
    if (!this.worker) {
      this.worker = this.workerFactory();
    }
    return this.worker;
  }

  private clearActiveTimer() {
    if (this.activeTimer !== null) {
      clearTimeout(this.activeTimer);
      this.activeTimer = null;
    }
  }

  public stop(): void {
    this.clearActiveTimer();
    this.activeReqId = null;
    if (this.worker) {
      this.worker.terminate();
      this.worker = null;
    }
    if (this.pendingReject) {
      const reject = this.pendingReject;
      this.pendingReject = null;
      reject(new Error('__USER_STOPPED__'));
    }
  }

  public reset(): void {
    this.stop();
  }

  public async run(request: PythonRunRequest): Promise<PythonRunResult> {
    const rawTimeout = request.timeoutMs ?? DEFAULT_PYODIDE_TIMEOUT_MS;
    const timeoutMs = Number.isFinite(rawTimeout) && rawTimeout > 0 ? rawTimeout : DEFAULT_PYODIDE_TIMEOUT_MS;
    const reqId = `py-${++this.runCounter}`;
    const startedAt = Date.now();
    const totalCount = request.testCases?.length ?? 0;
    const blockedRun = (reason: string): PythonRunResult => ({
      status: 'error',
      stdout: '',
      stderr: reason,
      truncated: false,
      testResults: [],
      passedCount: 0,
      totalCount,
      allPassed: false,
      errorHintVi: null,
      durationMs: Date.now() - startedAt,
    });
    if (this.pendingReject) return blockedRun('Một lượt chạy Python đang diễn ra. Hãy đợi lượt đó kết thúc.');

    let worker: WorkerLike;
    try {
      worker = this.ensureWorker();
    } catch {
      return blockedRun('Không khởi chạy được Web Worker Python. Hãy tải lại ứng dụng và thử lại.');
    }

    this.activeReqId = reqId;

    return new Promise<PythonRunResult>((resolve) => {
      let settled = false;

      const finish = (result: PythonRunResult) => {
        if (settled) return;
        settled = true;
        this.clearActiveTimer();
        if (this.activeReqId === reqId) {
          this.activeReqId = null;
        }
        this.pendingReject = null;
        worker.removeEventListener('message', onMessage);
        worker.removeEventListener('error', onError);
        resolve(result);
      };

      this.pendingReject = (reason?: unknown) => {
        if (reason instanceof Error && reason.message === '__USER_STOPPED__') {
          finish({
            status: 'stopped',
            stdout: '',
            stderr: 'Đã dừng thực thi theo yêu cầu của bạn và khởi tạo lại Worker sạch.',
            truncated: false,
            testResults: [],
            passedCount: 0,
            totalCount: request.testCases?.length ?? 0,
            allPassed: false,
            errorHintVi: 'Nếu chương trình có vòng lặp `while`, hãy kiểm tra điều kiện thoát vòng lặp.',
            durationMs: Date.now() - startedAt,
          });
        }
      };

      const onMessage = (event: { data?: unknown }) => {
        // Ignore stale events arriving late from a terminated/superseded worker or older job ID
        if (settled || worker !== this.worker || this.activeReqId !== reqId) return;
        const msg = event.data as
          | {
              id?: string;
              type?: string;
              stdout?: string;
              stderr?: string;
              truncated?: boolean;
              testResults?: PythonTestResult[];
              errorHintVi?: string | null;
              durationMs?: number;
              error?: string;
            }
          | undefined;
        if (!msg || msg.id !== reqId) return;

        if (msg.type === 'RESULT') {
          const results = msg.testResults ?? [];
          const passedCount = results.filter((t) => t.passed).length;
          const hasStderr = Boolean(msg.stderr?.trim());
          const allPassed = !hasStderr && results.length === totalCount && passedCount === totalCount;

          const firstFailedErr = results.find((t) => !t.passed)?.error ?? '';
          finish({
            status: 'completed',
            stdout: msg.stdout ?? '',
            stderr: msg.stderr ?? '',
            truncated: Boolean(msg.truncated),
            testResults: results,
            passedCount,
            totalCount,
            allPassed,
            errorHintVi:
              msg.errorHintVi ??
              translatePythonErrorToVi((msg.stderr || firstFailedErr) ?? '', request.code)?.hintVi ??
              null,
            durationMs: msg.durationMs ?? Date.now() - startedAt,
          });
        } else if (msg.type === 'ERROR') {
          worker.terminate();
          if (this.worker === worker) this.worker = null;
          const capped = capOutputText(msg.error ?? 'Lỗi khởi chạy Pyodide Worker.');
          finish({
            status: 'error',
            stdout: '',
            stderr: capped.text,
            truncated: capped.truncated,
            testResults: [],
            passedCount: 0,
            totalCount: request.testCases?.length ?? 0,
            allPassed: false,
            errorHintVi: translatePythonErrorToVi(capped.text)?.hintVi ?? null,
            durationMs: Date.now() - startedAt,
          });
        }
      };

      const onError = (event: { message?: string }) => {
        if (settled || worker !== this.worker || this.activeReqId !== reqId) return;
        worker.terminate();
        if (this.worker === worker) this.worker = null;
        const msg = event.message ?? 'Lỗi không xác định trong Pyodide Web Worker.';
        finish({
          status: 'error',
          stdout: '',
          stderr: msg,
          truncated: false,
          testResults: [],
          passedCount: 0,
          totalCount: request.testCases?.length ?? 0,
          allPassed: false,
          errorHintVi: translatePythonErrorToVi(msg)?.hintVi ?? null,
          durationMs: Date.now() - startedAt,
        });
      };

      worker.addEventListener('message', onMessage);
      worker.addEventListener('error', onError);

      this.activeTimer = setTimeout(() => {
        if (this.worker === worker) {
          this.worker.terminate();
          this.worker = null;
        } else {
          worker.terminate();
        }
        finish({
          status: 'timeout',
          stdout: '',
          stderr: `TimeoutError: Chương trình vượt quá giới hạn ${timeoutMs}ms (nghi ngờ vòng lặp vô hạn) và đã bị ngắt an toàn.`,
          truncated: false,
          testResults: [],
          passedCount: 0,
          totalCount: request.testCases?.length ?? 0,
          allPassed: false,
          errorHintVi:
            'Hãy kiểm tra biến đếm trong vòng lặp `while` hoặc đệ quy thiếu điều kiện dừng.',
          durationMs: Date.now() - startedAt,
        });
      }, timeoutMs);

      const mergedPackages = Array.from(
        new Set([
          ...(request.requiredPackages ?? []),
          ...inferPyodidePackages(request.code, request.testCases),
        ]),
      );

      worker.postMessage({
        id: reqId,
        type: 'RUN',
        code: request.code,
        stdin: request.stdin ?? '',
        requiredPackages: mergedPackages,
        testCases: request.testCases ?? [],
      });
    });
  }
}

let sharedClient: PyodideRunnerClient | null = null;
export function getSharedPyodideClient(): PyodideRunnerClient {
  if (!sharedClient) {
    sharedClient = new PyodideRunnerClient();
  }
  return sharedClient;
}
