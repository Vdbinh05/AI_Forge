import type { TestCase } from '@/types/domain';
import { capOutputText, translatePythonErrorToVi } from '@/lib/code-runner/errorHints';
import { inferPyodidePackages, stripPythonStringsAndComments } from '@/lib/code-runner/pyodideHarness';
import pyodidePackages from '@/lib/code-runner/pyodidePackages.json';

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
  /** Optional consumer identity to isolate `stop(ownerId)` across shared-client components. */
  ownerId?: string;
  /** Optional caller token echoed back in `PythonRunResult.runToken` to guard against stale UI commits. */
  runToken?: string;
}

export type PythonRunnerStatus =
  | 'idle'
  | 'loading_runtime'
  | 'running'
  | 'completed'
  | 'timeout'
  | 'stopped'
  | 'error';

export type PythonRunnerErrorCode =
  | 'RUNNER_BUSY'
  | 'WORKER_INIT_FAILED'
  | 'CIRCUIT_OPEN'
  | 'POST_MESSAGE_FAILED'
  | 'WORKER_RUNTIME_ERROR';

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
  errorCode?: PythonRunnerErrorCode;
  runToken?: string;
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

interface ExtendedWorkerLike extends WorkerLike {
  addEventListener: (
    type: 'message' | 'error' | 'messageerror',
    listener: (ev: { data?: unknown; message?: string }) => void,
  ) => void;
  removeEventListener: (
    type: 'message' | 'error' | 'messageerror',
    listener: (ev: { data?: unknown; message?: string }) => void,
  ) => void;
}

export interface VisibilitySourceLike {
  readonly hidden?: boolean;
  readonly visibilityState?: string;
  addEventListener: (type: 'visibilitychange', listener: () => void) => void;
  removeEventListener: (type: 'visibilitychange', listener: () => void) => void;
}

export interface PyodideRunnerOptions {
  /** Release idle Pyodide worker after all consumers unmount (default: 60,000 ms). */
  idleTtlMs?: number;
  /** Release idle Pyodide worker when tab remains hidden without active runs (default: 90,000 ms). */
  hiddenIdleTtlMs?: number;
  /** Consecutive worker boot crashes before opening circuit breaker cooldown (default: 3). */
  maxConsecutiveBootFailures?: number;
  /** Base cooldown duration in ms when boot circuit breaker opens (default: 5,000 ms, capped at 30,000 ms). */
  bootCooldownMs?: number;
  /** Injectable wall-clock provider for deterministic testing. */
  now?: () => number;
  /** Injectable document visibility source for deterministic testing. */
  visibilitySource?: VisibilitySourceLike | null;
}

export const DEFAULT_PYODIDE_TIMEOUT_MS = 5000;
export const DEFAULT_PYODIDE_IDLE_TTL_MS = 60_000;
export const DEFAULT_PYODIDE_HIDDEN_IDLE_TTL_MS = 90_000;
export const DEFAULT_MAX_CONSECUTIVE_BOOT_FAILURES = 3;
export const DEFAULT_BOOT_COOLDOWN_MS = 5_000;
const MAX_BOOT_COOLDOWN_MS = 30_000;
const MAX_TEST_ERROR_BYTES = 4 * 1024;
const MAX_TEST_ERROR_LINES = 40;

/**
 * Infers Pyodide packages referenced via module attributes inside grading `testCases`
 * (e.g. `sqlite3.connect(...)` or `np.allclose(...)`) even when `requiredPackages` was omitted
 * and learner code has no top-level import statement.
 */
export function inferTestCasePackages(
  testCases?: ReadonlyArray<Pick<TestCase, 'testCode'>>,
): string[] {
  if (!testCases || testCases.length === 0) return [];
  const supported = new Set<string>(pyodidePackages);
  const detected = new Set<string>();
  for (const tc of testCases) {
    if (!tc?.testCode) continue;
    const stripped = stripPythonStringsAndComments(tc.testCode);
    if (/\b(?:numpy|np)\s*\./.test(stripped) && supported.has('numpy')) {
      detected.add('numpy');
    }
    if (/\bsqlite3\s*\./.test(stripped) && supported.has('sqlite3')) {
      detected.add('sqlite3');
    }
  }
  return Array.from(detected);
}

function unrefTimer(timer: ReturnType<typeof setTimeout> | null): void {
  if (timer && typeof timer === 'object' && 'unref' in timer && typeof timer.unref === 'function') {
    timer.unref();
  }
}

export class PyodideRunnerClient {
  private worker: WorkerLike | null = null;
  private workerFactory: () => WorkerLike;
  private pendingStopHandler: ((reason?: unknown) => void) | null = null;
  private activeTimer: ReturnType<typeof setTimeout> | null = null;
  private activeReqId: string | null = null;
  private activeOwnerId: string | null = null;
  private runCounter = 0;
  private consumerSeq = 0;

  private readonly activeConsumers = new Set<string>();
  private zeroConsumerIdleTimer: ReturnType<typeof setTimeout> | null = null;
  private hiddenIdleTimer: ReturnType<typeof setTimeout> | null = null;
  private idleVisibilityListenerAttached = false;

  private readonly bootVerifiedWorkers = new WeakSet<WorkerLike>();
  private consecutiveBootFailures = 0;
  private circuitOpenUntil = 0;

  private readonly idleTtlMs: number;
  private readonly hiddenIdleTtlMs: number;
  private readonly maxConsecutiveBootFailures: number;
  private readonly bootCooldownMs: number;
  private readonly now: () => number;
  private readonly visibilitySource: VisibilitySourceLike | null;

  private readonly onIdleVisibilityChange = (): void => {
    if (this.isDocumentHidden()) {
      this.scheduleIdleReleaseIfEligible();
    } else {
      this.clearHiddenIdleTimer();
    }
  };

  constructor(workerFactory?: () => WorkerLike, options?: PyodideRunnerOptions) {
    this.workerFactory =
      workerFactory ??
      (() =>
        new Worker(new URL('../../workers/pyodide.worker.ts', import.meta.url), {
          type: 'module',
        }));
    this.idleTtlMs = options?.idleTtlMs ?? DEFAULT_PYODIDE_IDLE_TTL_MS;
    this.hiddenIdleTtlMs = options?.hiddenIdleTtlMs ?? DEFAULT_PYODIDE_HIDDEN_IDLE_TTL_MS;
    this.maxConsecutiveBootFailures = Math.max(
      1,
      options?.maxConsecutiveBootFailures ?? DEFAULT_MAX_CONSECUTIVE_BOOT_FAILURES,
    );
    this.bootCooldownMs = Math.max(0, options?.bootCooldownMs ?? DEFAULT_BOOT_COOLDOWN_MS);
    this.now = options?.now ?? (() => Date.now());
    this.visibilitySource =
      options?.visibilitySource !== undefined
        ? options.visibilitySource
        : typeof document !== 'undefined'
          ? (document as unknown as VisibilitySourceLike)
          : null;
  }

  private isDocumentHidden(): boolean {
    if (!this.visibilitySource) return false;
    if (typeof this.visibilitySource.visibilityState === 'string') {
      return this.visibilitySource.visibilityState === 'hidden';
    }
    return Boolean(this.visibilitySource.hidden);
  }

  private ensureIdleVisibilityWatch(): void {
    if (!this.visibilitySource || this.idleVisibilityListenerAttached) return;
    if (this.hiddenIdleTtlMs <= 0) return;
    if (this.worker === null && this.activeConsumers.size === 0) return;
    this.visibilitySource.addEventListener('visibilitychange', this.onIdleVisibilityChange);
    this.idleVisibilityListenerAttached = true;
  }

  private detachIdleVisibilityWatchIfUnused(): void {
    if (!this.visibilitySource || !this.idleVisibilityListenerAttached) return;
    if (this.worker !== null || this.activeConsumers.size > 0 || this.pendingStopHandler !== null) {
      return;
    }
    this.visibilitySource.removeEventListener('visibilitychange', this.onIdleVisibilityChange);
    this.idleVisibilityListenerAttached = false;
  }

  private clearActiveTimer(): void {
    if (this.activeTimer !== null) {
      clearTimeout(this.activeTimer);
      this.activeTimer = null;
    }
  }

  private clearZeroConsumerIdleTimer(): void {
    if (this.zeroConsumerIdleTimer !== null) {
      clearTimeout(this.zeroConsumerIdleTimer);
      this.zeroConsumerIdleTimer = null;
    }
  }

  private clearHiddenIdleTimer(): void {
    if (this.hiddenIdleTimer !== null) {
      clearTimeout(this.hiddenIdleTimer);
      this.hiddenIdleTimer = null;
    }
  }

  private releaseIdleWorker(): void {
    if (this.pendingStopHandler !== null) return;
    this.clearZeroConsumerIdleTimer();
    this.clearHiddenIdleTimer();
    if (this.worker) {
      const target = this.worker;
      this.worker = null;
      try {
        target.terminate();
      } catch {
        // Ignore terminate errors on already-closed workers
      }
    }
    this.detachIdleVisibilityWatchIfUnused();
  }

  private scheduleIdleReleaseIfEligible(): void {
    if (!this.worker || this.pendingStopHandler !== null) {
      this.clearZeroConsumerIdleTimer();
      this.clearHiddenIdleTimer();
      this.detachIdleVisibilityWatchIfUnused();
      return;
    }

    this.ensureIdleVisibilityWatch();

    if (this.activeConsumers.size === 0 && this.idleTtlMs > 0) {
      if (this.zeroConsumerIdleTimer === null) {
        this.zeroConsumerIdleTimer = setTimeout(() => {
          this.zeroConsumerIdleTimer = null;
          if (this.activeConsumers.size === 0 && this.pendingStopHandler === null) {
            this.releaseIdleWorker();
          }
        }, this.idleTtlMs);
        unrefTimer(this.zeroConsumerIdleTimer);
      }
    } else {
      this.clearZeroConsumerIdleTimer();
    }

    if (this.isDocumentHidden() && this.hiddenIdleTtlMs > 0) {
      if (this.hiddenIdleTimer === null) {
        this.hiddenIdleTimer = setTimeout(() => {
          this.hiddenIdleTimer = null;
          if (this.isDocumentHidden() && this.pendingStopHandler === null) {
            this.releaseIdleWorker();
          }
        }, this.hiddenIdleTtlMs);
        unrefTimer(this.hiddenIdleTimer);
      }
    } else {
      this.clearHiddenIdleTimer();
    }
  }

  private recordBootFailure(): void {
    this.consecutiveBootFailures += 1;
    if (this.consecutiveBootFailures >= this.maxConsecutiveBootFailures && this.bootCooldownMs > 0) {
      const exponent = Math.min(
        4,
        this.consecutiveBootFailures - this.maxConsecutiveBootFailures,
      );
      const delay = Math.min(MAX_BOOT_COOLDOWN_MS, this.bootCooldownMs * 2 ** exponent);
      this.circuitOpenUntil = this.now() + delay;
    }
  }

  private recordBootSuccess(worker: WorkerLike): void {
    this.bootVerifiedWorkers.add(worker);
    this.consecutiveBootFailures = 0;
    this.circuitOpenUntil = 0;
  }

  private ensureWorker(): WorkerLike {
    if (!this.worker) {
      this.worker = this.workerFactory();
    }
    return this.worker;
  }

  /**
   * Registers an active UI consumer (`CodePlaygroundPanel`, `AssessmentRunnerClient`, `OnboardingPage`).
   * Keeps the warm Pyodide worker alive across consecutive exercises while mounted, and automatically
   * stops any in-flight job owned by this consumer + schedules WASM RAM release on unmount.
   */
  public acquireConsumer(ownerId?: string): () => void {
    const resolvedId = ownerId ?? `py-consumer-${++this.consumerSeq}`;
    this.activeConsumers.add(resolvedId);
    this.clearZeroConsumerIdleTimer();
    this.ensureIdleVisibilityWatch();
    let released = false;
    return () => {
      if (released) return;
      released = true;
      this.releaseConsumer(resolvedId);
    };
  }

  public releaseConsumer(ownerId: string): void {
    if (!this.activeConsumers.delete(ownerId)) return;
    if (this.pendingStopHandler !== null && this.activeOwnerId === ownerId) {
      this.stop(ownerId);
    }
    this.scheduleIdleReleaseIfEligible();
  }

  public getConsumerCount(): number {
    return this.activeConsumers.size;
  }

  public hasLiveWorker(): boolean {
    return this.worker !== null;
  }

  public isRunning(ownerId?: string): boolean {
    if (this.pendingStopHandler === null) return false;
    if (ownerId !== undefined) return this.activeOwnerId === ownerId;
    return true;
  }

  public getActiveOwnerId(): string | null {
    return this.activeOwnerId;
  }

  public getCircuitBreakerState(): {
    consecutiveBootFailures: number;
    isOpen: boolean;
    remainingCooldownMs: number;
  } {
    const remaining = Math.max(0, this.circuitOpenUntil - this.now());
    return {
      consecutiveBootFailures: this.consecutiveBootFailures,
      isOpen: remaining > 0,
      remainingCooldownMs: remaining,
    };
  }

  /**
   * Stops execution. When `ownerId` is provided, strictly isolates cancellation so an unmounting
   * or resetting sibling component NEVER kills another component's active run or warm idle worker.
   */
  public stop(ownerId?: string): boolean {
    if (ownerId !== undefined) {
      if (this.pendingStopHandler === null) {
        return false;
      }
      if (this.activeOwnerId !== null && this.activeOwnerId !== ownerId) {
        return false;
      }
    }

    this.clearActiveTimer();
    this.clearZeroConsumerIdleTimer();
    this.clearHiddenIdleTimer();
    this.activeReqId = null;
    this.activeOwnerId = null;

    if (this.worker) {
      const target = this.worker;
      this.worker = null;
      try {
        target.terminate();
      } catch {
        // Ignore terminate errors
      }
    }

    if (this.pendingStopHandler) {
      const triggerStop = this.pendingStopHandler;
      this.pendingStopHandler = null;
      triggerStop(new Error('__USER_STOPPED__'));
      return true;
    }

    this.detachIdleVisibilityWatchIfUnused();
    return false;
  }

  public reset(ownerId?: string): void {
    // Allow explicit user Reset to clear cooldown window for one fresh boot probe
    this.circuitOpenUntil = 0;
    if (ownerId !== undefined) {
      this.stop(ownerId);
      return;
    }
    this.stop();
  }

  public dispose(): void {
    this.activeConsumers.clear();
    this.stop();
    this.releaseIdleWorker();
  }

  public async run(request: PythonRunRequest): Promise<PythonRunResult> {
    const rawTimeout = request.timeoutMs ?? DEFAULT_PYODIDE_TIMEOUT_MS;
    const timeoutMs =
      Number.isFinite(rawTimeout) && rawTimeout > 0 ? rawTimeout : DEFAULT_PYODIDE_TIMEOUT_MS;
    const startedAt = this.now();
    const totalCount = request.testCases?.length ?? 0;

    const blockedRun = (
      reason: string,
      errorCode: PythonRunnerErrorCode,
    ): PythonRunResult => ({
      status: 'error',
      stdout: '',
      stderr: reason,
      truncated: false,
      testResults: [],
      passedCount: 0,
      totalCount,
      allPassed: false,
      errorHintVi: null,
      durationMs: Math.max(0, this.now() - startedAt),
      errorCode,
      ...(request.runToken !== undefined ? { runToken: request.runToken } : {}),
    });

    if (this.pendingStopHandler !== null) {
      return blockedRun(
        'Một lượt chạy Python đang diễn ra. Hãy đợi lượt đó kết thúc.',
        'RUNNER_BUSY',
      );
    }

    const remainingCooldownMs = this.circuitOpenUntil - this.now();
    if (remainingCooldownMs > 0) {
      const waitSec = Math.max(1, Math.ceil(remainingCooldownMs / 1000));
      return blockedRun(
        `Trình thực thi Python trình duyệt vừa gặp lỗi khởi tạo liên tiếp nên tạm ngắt bảo vệ ${waitSec}s (tránh nhân tiến trình Worker). Hãy kiểm tra tài nguyên /pyodide hoặc bấm Đặt lại để thử lại.`,
        'CIRCUIT_OPEN',
      );
    }

    this.clearZeroConsumerIdleTimer();
    this.clearHiddenIdleTimer();

    let worker: WorkerLike;
    try {
      worker = this.ensureWorker();
    } catch {
      this.recordBootFailure();
      return blockedRun(
        'Không khởi chạy được Web Worker Python. Hãy tải lại ứng dụng và thử lại.',
        'WORKER_INIT_FAILED',
      );
    }

    const reqId = `py-${++this.runCounter}`;
    const deadlineAt = startedAt + timeoutMs;
    this.activeReqId = reqId;
    this.activeOwnerId = request.ownerId ?? null;

    return new Promise<PythonRunResult>((resolve) => {
      let settled = false;
      const extWorker = worker as ExtendedWorkerLike;
      const visSource = this.visibilitySource;

      const withRunToken = (res: PythonRunResult): PythonRunResult =>
        request.runToken !== undefined ? { ...res, runToken: request.runToken } : res;

      const finish = (result: PythonRunResult): void => {
        if (settled) return;
        settled = true;
        this.clearActiveTimer();
        if (visSource) {
          visSource.removeEventListener('visibilitychange', checkWallClockDeadline);
        }
        if (this.activeReqId === reqId) {
          this.activeReqId = null;
          this.activeOwnerId = null;
        }
        if (this.pendingStopHandler === onExternalStop) {
          this.pendingStopHandler = null;
        }
        try {
          extWorker.removeEventListener('message', onMessage);
          extWorker.removeEventListener('error', onError);
          extWorker.removeEventListener('messageerror', onMessageError);
        } catch {
          // Ignore listener removal errors on dead mock objects
        }
        this.scheduleIdleReleaseIfEligible();
        resolve(withRunToken(result));
      };

      const terminateRunWorker = (): void => {
        if (this.worker === worker) {
          this.worker = null;
        }
        try {
          worker.terminate();
        } catch {
          // Ignore terminate errors
        }
      };

      const triggerTimeout = (): void => {
        if (settled) return;
        terminateRunWorker();
        finish({
          status: 'timeout',
          stdout: '',
          stderr: `TimeoutError: Chương trình vượt quá giới hạn ${timeoutMs}ms (nghi ngờ vòng lặp vô hạn) và đã bị ngắt an toàn.`,
          truncated: false,
          testResults: [],
          passedCount: 0,
          totalCount,
          allPassed: false,
          errorHintVi:
            'Hãy kiểm tra biến đếm trong vòng lặp `while` hoặc đệ quy thiếu điều kiện dừng.',
          durationMs: Math.max(0, this.now() - startedAt),
        });
      };

      const checkWallClockDeadline = (): void => {
        if (settled) return;
        const remaining = deadlineAt - this.now();
        if (remaining <= 0) {
          triggerTimeout();
          return;
        }
        this.clearActiveTimer();
        this.activeTimer = setTimeout(checkWallClockDeadline, remaining);
      };

      const onExternalStop = (reason?: unknown): void => {
        if (reason instanceof Error && reason.message === '__USER_STOPPED__') {
          finish({
            status: 'stopped',
            stdout: '',
            stderr: 'Đã dừng thực thi theo yêu cầu của bạn và khởi tạo lại Worker sạch.',
            truncated: false,
            testResults: [],
            passedCount: 0,
            totalCount,
            allPassed: false,
            errorHintVi:
              'Nếu chương trình có vòng lặp `while`, hãy kiểm tra điều kiện thoát vòng lặp.',
            durationMs: Math.max(0, this.now() - startedAt),
          });
        }
      };

      this.pendingStopHandler = onExternalStop;

      const onMessage = (event: { data?: unknown }): void => {
        // Ignore stale events arriving late from a terminated/superseded worker or older job ID
        if (settled || worker !== this.worker || this.activeReqId !== reqId) return;
        const msg = event.data as
          | {
              id?: string;
              type?: string;
              fatal?: boolean;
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
          this.recordBootSuccess(worker);
          const cappedOut = capOutputText(msg.stdout ?? '');
          const cappedErr = capOutputText(msg.stderr ?? '');
          const results = (msg.testResults ?? []).map((tc) => ({
            ...tc,
            error: tc.error
              ? capOutputText(tc.error, MAX_TEST_ERROR_BYTES, MAX_TEST_ERROR_LINES).text
              : '',
          }));
          const passedCount = results.filter((t) => t.passed).length;
          const hasStderr = Boolean(cappedErr.text.trim());
          const allPassed =
            !hasStderr && results.length === totalCount && passedCount === totalCount;

          const firstFailedErr = results.find((t) => !t.passed)?.error ?? '';
          finish({
            status: 'completed',
            stdout: cappedOut.text,
            stderr: cappedErr.text,
            truncated: Boolean(msg.truncated) || cappedOut.truncated || cappedErr.truncated,
            testResults: results,
            passedCount,
            totalCount,
            allPassed,
            errorHintVi:
              msg.errorHintVi ??
              translatePythonErrorToVi((cappedErr.text || firstFailedErr) ?? '', request.code)
                ?.hintVi ??
              null,
            durationMs: msg.durationMs ?? Math.max(0, this.now() - startedAt),
          });
        } else if (msg.type === 'ERROR') {
          const isNonFatal = msg.fatal === false;
          if (isNonFatal) {
            this.recordBootSuccess(worker);
          } else {
            if (!this.bootVerifiedWorkers.has(worker)) {
              this.recordBootFailure();
            }
            terminateRunWorker();
          }
          const capped = capOutputText(msg.error ?? 'Lỗi khởi chạy Pyodide Worker.');
          finish({
            status: 'error',
            stdout: '',
            stderr: capped.text,
            truncated: capped.truncated,
            testResults: [],
            passedCount: 0,
            totalCount,
            allPassed: false,
            errorHintVi: translatePythonErrorToVi(capped.text)?.hintVi ?? null,
            durationMs: Math.max(0, this.now() - startedAt),
            errorCode: isNonFatal ? 'WORKER_RUNTIME_ERROR' : 'WORKER_INIT_FAILED',
          });
        }
      };

      const onError = (event: { message?: string }): void => {
        if (settled || worker !== this.worker || this.activeReqId !== reqId) return;
        if (!this.bootVerifiedWorkers.has(worker)) {
          this.recordBootFailure();
        }
        terminateRunWorker();
        const capped = capOutputText(
          event.message ?? 'Lỗi không xác định trong Pyodide Web Worker.',
        );
        finish({
          status: 'error',
          stdout: '',
          stderr: capped.text,
          truncated: capped.truncated,
          testResults: [],
          passedCount: 0,
          totalCount,
          allPassed: false,
          errorHintVi: translatePythonErrorToVi(capped.text)?.hintVi ?? null,
          durationMs: Math.max(0, this.now() - startedAt),
          errorCode: 'WORKER_RUNTIME_ERROR',
        });
      };

      const onMessageError = (): void => {
        if (settled || worker !== this.worker || this.activeReqId !== reqId) return;
        terminateRunWorker();
        finish({
          status: 'error',
          stdout: '',
          stderr: 'Lỗi giải mã thông điệp IPC từ Pyodide Web Worker (messageerror).',
          truncated: false,
          testResults: [],
          passedCount: 0,
          totalCount,
          allPassed: false,
          errorHintVi: null,
          durationMs: Math.max(0, this.now() - startedAt),
          errorCode: 'POST_MESSAGE_FAILED',
        });
      };

      extWorker.addEventListener('message', onMessage);
      extWorker.addEventListener('error', onError);
      extWorker.addEventListener('messageerror', onMessageError);
      if (visSource) {
        visSource.addEventListener('visibilitychange', checkWallClockDeadline);
      }

      this.activeTimer = setTimeout(checkWallClockDeadline, timeoutMs);

      const mergedPackages = Array.from(
        new Set([
          ...(request.requiredPackages ?? []),
          ...inferPyodidePackages(request.code, request.testCases),
          ...inferTestCasePackages(request.testCases),
        ]),
      );

      try {
        worker.postMessage({
          id: reqId,
          type: 'RUN',
          code: request.code,
          stdin: request.stdin ?? '',
          requiredPackages: mergedPackages,
          testCases: request.testCases ?? [],
        });
      } catch (err) {
        const rawErr = err instanceof Error ? err.message : String(err);
        // Only terminate worker if postMessage failed due to dead worker state rather than DataCloneError
        const isCloneErr =
          (err instanceof Error && err.name === 'DataCloneError') ||
          /DataCloneError|could not be cloned/i.test(rawErr);
        if (!isCloneErr) {
          if (!this.bootVerifiedWorkers.has(worker)) {
            this.recordBootFailure();
          }
          terminateRunWorker();
        }
        const capped = capOutputText(
          `Không gửi được yêu cầu thực thi tới Pyodide Web Worker: ${rawErr}`,
        );
        finish({
          status: 'error',
          stdout: '',
          stderr: capped.text,
          truncated: capped.truncated,
          testResults: [],
          passedCount: 0,
          totalCount,
          allPassed: false,
          errorHintVi: null,
          durationMs: Math.max(0, this.now() - startedAt),
          errorCode: 'POST_MESSAGE_FAILED',
        });
      }
    });
  }
}

export interface LayoutableEditorLike {
  layout: () => void;
}

export interface EditorLayoutBridgeEnv {
  visibilitySource?: VisibilitySourceLike | null;
  ResizeObserverImpl?: typeof ResizeObserver | null;
  requestFrame?: (cb: () => void) => number;
  cancelFrame?: (id: number) => void;
}

/**
 * Visibility-aware Monaco layout bridge (`ISS-16-002` / `01_LIMITS.md` line 15):
 * replaces `automaticLayout: true` with a single `ResizeObserver` coalesced by `requestAnimationFrame`
 * that performs 0 work while `document.hidden === true` (or when hidden in an inactive mobile tab),
 * syncs once when returning to `visible`, and never calls `editor.layout()` after disposal.
 */
export function attachVisibilityAwareEditorLayout(
  editor: LayoutableEditorLike,
  container: { clientWidth?: number; clientHeight?: number } | null,
  env?: EditorLayoutBridgeEnv,
): () => void {
  let disposed = false;
  let rafId: number | null = null;

  const visSource =
    env?.visibilitySource !== undefined
      ? env.visibilitySource
      : typeof document !== 'undefined'
        ? (document as unknown as VisibilitySourceLike)
        : null;

  const ResizeObs =
    env?.ResizeObserverImpl !== undefined
      ? env.ResizeObserverImpl
      : typeof ResizeObserver !== 'undefined'
        ? ResizeObserver
        : null;

  const reqFrame =
    env?.requestFrame ??
    (typeof requestAnimationFrame === 'function'
      ? (cb: () => void) => requestAnimationFrame(cb)
      : (cb: () => void) => setTimeout(cb, 16) as unknown as number);

  const canFrame =
    env?.cancelFrame ??
    (typeof cancelAnimationFrame === 'function'
      ? (id: number) => cancelAnimationFrame(id)
      : (id: number) => clearTimeout(id));

  const isHidden = (): boolean => {
    if (!visSource) return false;
    if (typeof visSource.visibilityState === 'string') {
      return visSource.visibilityState === 'hidden';
    }
    return Boolean(visSource.hidden);
  };

  const hasVisibleBox = (): boolean => {
    if (!container) return true;
    const w = container.clientWidth ?? 1;
    const h = container.clientHeight ?? 1;
    return w > 0 && h > 0;
  };

  const scheduleSingleLayout = (): void => {
    if (disposed || isHidden() || !hasVisibleBox()) return;
    if (rafId !== null) return;
    rafId = reqFrame(() => {
      rafId = null;
      if (disposed || isHidden() || !hasVisibleBox()) return;
      try {
        editor.layout();
      } catch {
        // Guard against race if Monaco disposes internally during frame turn
      }
    });
  };

  const onVisibilityChange = (): void => {
    if (disposed) return;
    if (isHidden()) {
      if (rafId !== null) {
        canFrame(rafId);
        rafId = null;
      }
      return;
    }
    // Single sync pass on returning from hidden -> visible (01_LIMITS.md line 15)
    scheduleSingleLayout();
  };

  let observer: ResizeObserver | null = null;
  if (ResizeObs && container) {
    observer = new ResizeObs(() => {
      scheduleSingleLayout();
    });
    observer.observe(container as unknown as Element);
  }

  if (visSource) {
    visSource.addEventListener('visibilitychange', onVisibilityChange);
  }

  scheduleSingleLayout();

  return () => {
    if (disposed) return;
    disposed = true;
    if (rafId !== null) {
      canFrame(rafId);
      rafId = null;
    }
    if (observer) {
      observer.disconnect();
      observer = null;
    }
    if (visSource) {
      visSource.removeEventListener('visibilitychange', onVisibilityChange);
    }
  };
}

let sharedClient: PyodideRunnerClient | null = null;
export function getSharedPyodideClient(): PyodideRunnerClient {
  if (!sharedClient) {
    sharedClient = new PyodideRunnerClient();
  }
  return sharedClient;
}
