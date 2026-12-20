'use client';

import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  HelpCircle,
  Maximize2,
  Minimize2,
  Play,
  RotateCcw,
  Square,
  XCircle,
} from 'lucide-react';
import type { CodingAttempt, ExecutionRuntime, Exercise } from '@/types/domain';
import {
  attachVisibilityAwareEditorLayout,
  getSharedPyodideClient,
  type PythonRunResult,
  type PythonRunnerStatus,
} from '@/lib/code-runner/pyodideClient';
import {
  createInitialHintState,
  getVisibleHints,
  revealNextHint,
  type HintLadderRevealState,
} from '@/lib/mentor/hints';
import { RuntimeNotice } from '@/components/RuntimeNotice';
import { MarkdownLesson } from '@/components/MarkdownLesson';
import { CopyablePre } from '@/components/ForgeMotifs';
import { verifyLocalExerciseReceipt } from '@/lib/code-runner/localReceipt';
import {
  createDebouncedDraftSaver,
  ensureInitializedStorage,
  formatStorageQuotaErrorVi,
  isQuotaExceededError,
  readExerciseHydrationState,
  recordExerciseHintReveal,
  saveExerciseDraftCode,
  type DebouncedDraftSaverController,
} from '@/lib/storage/db';

const MonacoEditor = dynamic(
  async () => {
    const { default: Editor, loader } = await import('@monaco-editor/react');
    loader.config({ paths: { vs: '/monaco/vs' } });
    return Editor;
  },
  { ssr: false },
);

const MONACO_EDITOR_OPTIONS = {
  minimap: { enabled: false },
  fontSize: 14,
  lineHeight: 22,
  tabSize: 4,
  fontLigatures: false,
  scrollBeyondLastLine: false,
  automaticLayout: false,
} as const;

function resolveDocumentDarkMode(): boolean {
  if (typeof document === 'undefined' || typeof window === 'undefined') {
    return false;
  }
  const explicitTheme = document.documentElement.getAttribute('data-theme');
  if (explicitTheme === 'dark') return true;
  if (explicitTheme === 'light') return false;
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
}

function useEffectiveDarkMode(): boolean {
  const [isDark, setIsDark] = useState<boolean>(resolveDocumentDarkMode);

  useEffect(() => {
    if (typeof document === 'undefined' || typeof window === 'undefined') return;
    const sync = () => setIsDark(resolveDocumentDarkMode());
    sync();

    const observer = new MutationObserver(sync);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme'],
    });
    const media =
      typeof window.matchMedia === 'function'
        ? window.matchMedia('(prefers-color-scheme: dark)')
        : null;
    media?.addEventListener('change', sync);

    return () => {
      observer.disconnect();
      media?.removeEventListener('change', sync);
    };
  }, []);

  return isDark;
}

export interface CodePlaygroundPanelProps {
  titleVi: string;
  initialCode: string;
  initialStdin?: string;
  executionRuntime?: ExecutionRuntime;
  requiredPackages?: string[];
  exercise?: Exercise;
  examMode?: boolean;
  independentMode?: boolean;
  hasVariantExercise?: boolean;
  variantHref?: string;
  embeddedInExercise?: boolean;
  layoutMode?: 'split' | 'stacked';
  problemSlot?: ReactNode;
  onAttemptRecorded?: (attempt: CodingAttempt, result: PythonRunResult) => void | Promise<void>;
}

export function CodePlaygroundPanel({
  titleVi,
  initialCode,
  initialStdin = '',
  executionRuntime = 'PYODIDE_BROWSER',
  requiredPackages = [],
  exercise,
  examMode = false,
  independentMode = false,
  hasVariantExercise = true,
  variantHref,
  embeddedInExercise = false,
  layoutMode = 'stacked',
  problemSlot,
  onAttemptRecorded,
}: CodePlaygroundPanelProps) {
  const rawUid = useId();
  const ownerId = useMemo(
    () => `playground-${rawUid.replace(/[^a-zA-Z0-9_-]/g, '')}-${exercise?.id ?? 'free'}`,
    [rawUid, exercise?.id],
  );
  const isDark = useEffectiveDarkMode();

  const [code, setCode] = useState(initialCode);
  const [stdin, setStdin] = useState(initialStdin);
  const [usePlainEditor, setUsePlainEditor] = useState(true);
  const [focusEditor, setFocusEditor] = useState(false);
  const [mobileTab, setMobileTab] = useState<'problem' | 'code' | 'result'>('code');
  const [status, setStatus] = useState<PythonRunnerStatus>('idle');
  const [result, setResult] = useState<PythonRunResult | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [hintState, setHintState] = useState<HintLadderRevealState>(() =>
    createInitialHintState(exercise?.id ?? 'playground'),
  );
  const [receiptInput, setReceiptInput] = useState('');
  const [receiptFeedback, setReceiptFeedback] = useState<{ ok: boolean; msg: string } | null>(null);
  const [hasPriorAttempt, setHasPriorAttempt] = useState(false);
  const [hasPassedBefore, setHasPassedBefore] = useState(false);

  const confirmSolutionDialogRef = useRef<HTMLDialogElement>(null);
  const dialogPointerDownInsideRef = useRef(false);
  const mountedRef = useRef(true);
  const activeRunTokenRef = useRef<string | null>(null);
  const userEditedRef = useRef(false);
  const draftSaverRef = useRef<DebouncedDraftSaverController | null>(null);
  const monacoContainerRef = useRef<HTMLDivElement>(null);
  const monacoEditorRef = useRef<{ layout: () => void } | null>(null);
  const monacoLayoutCleanupRef = useRef<(() => void) | null>(null);

  const canRunInBrowser = executionRuntime === 'PYODIDE_BROWSER';
  const isSplit = layoutMode === 'split';

  // Consumer lifecycle registration with PyodideRunnerClient (ISS-08-003/004 & ISS-16-001)
  useEffect(() => {
    mountedRef.current = true;
    if (!canRunInBrowser) {
      return () => {
        mountedRef.current = false;
      };
    }
    const release = getSharedPyodideClient().acquireConsumer(ownerId);
    return () => {
      mountedRef.current = false;
      activeRunTokenRef.current = null;
      release();
    };
  }, [canRunInBrowser, ownerId]);

  // Dispose Monaco visibility-aware ResizeObserver when switching back to plain textarea or unmounting
  useEffect(() => {
    if (usePlainEditor && monacoLayoutCleanupRef.current) {
      monacoLayoutCleanupRef.current();
      monacoLayoutCleanupRef.current = null;
      monacoEditorRef.current = null;
    }
  }, [usePlainEditor]);

  useEffect(() => {
    return () => {
      if (monacoLayoutCleanupRef.current) {
        monacoLayoutCleanupRef.current();
        monacoLayoutCleanupRef.current = null;
      }
      monacoEditorRef.current = null;
    };
  }, []);

  // Re-layout Monaco once when switching back to mobile 'code' tab or toggling focus mode
  useEffect(() => {
    if (!usePlainEditor && monacoEditorRef.current) {
      requestAnimationFrame(() => {
        try {
          monacoEditorRef.current?.layout();
        } catch {
          // Ignore layout race if unmounted
        }
      });
    }
  }, [mobileTab, focusEditor, usePlainEditor]);

  // Hydrate persisted draftCode / latest passing attempt + attach anti-write-storm autosaver (0 idle writes!)
  useEffect(() => {
    if (!exercise) return;
    let active = true;
    userEditedRef.current = false;
    const exId = exercise.id;
    const exLessonId = exercise.lessonId;

    const saver = createDebouncedDraftSaver({
      initialSavedValue: initialCode,
      debounceMs: 800,
      persist: async (nextDraft) => {
        try {
          await saveExerciseDraftCode(exId, exLessonId, nextDraft);
        } catch (err) {
          if (active && mountedRef.current && isQuotaExceededError(err)) {
            setSaveError(formatStorageQuotaErrorVi('lưu bản nháp code'));
          }
          throw err;
        }
      },
    });
    draftSaverRef.current = saver;

    void ensureInitializedStorage()
      .then(async () => {
        const hydration = await readExerciseHydrationState(exId, initialCode);
        if (!active || !mountedRef.current) return;
        if (hydration.priorAttemptsCount > 0) {
          setHasPriorAttempt(true);
        }
        if (hydration.hasPassedAttempt) {
          setHasPassedBefore(true);
        }
        if (!userEditedRef.current) {
          saver.markHydratedValue(hydration.hydratedCode);
          setCode(hydration.hydratedCode);
        }
        const persisted = hydration.interactionState;
        if (persisted) {
          setHintState((prev) => ({
            ...prev,
            highestLevelRevealed: Math.max(
              prev.highestLevelRevealed,
              persisted.maxHintLevelRevealed,
            ) as HintLadderRevealState['highestLevelRevealed'],
            usedSolutionReveal: prev.usedSolutionReveal || persisted.usedSolutionReveal,
          }));
        }
      })
      .catch(() => {});

    return () => {
      active = false;
      draftSaverRef.current = null;
      void saver.dispose().catch(() => undefined);
    };
  }, [exercise, initialCode]);

  const handleCodeChange = (nextCode: string) => {
    userEditedRef.current = true;
    setCode(nextCode);
    draftSaverRef.current?.schedule(nextCode);
  };

  const usesStdinByDesign =
    !exercise ||
    Boolean(initialStdin.trim()) ||
    Boolean(exercise.stdinDefault?.trim()) ||
    /\binput\s*\(|sys\.stdin/.test(
      `${exercise.starterCode ?? ''}\n${exercise.referenceSolution ?? ''}\n${code}`,
    );

  const recordAttempt = async (attempt: CodingAttempt, runResult: PythonRunResult) => {
    if (!mountedRef.current) return false;
    setIsSaving(true);
    try {
      await onAttemptRecorded?.(attempt, runResult);
      if (mountedRef.current) {
        setHasPriorAttempt(true);
        if (attempt.passed) {
          setHasPassedBefore(true);
        }
      }
      return true;
    } catch (err) {
      if (mountedRef.current) {
        setSaveError(
          isQuotaExceededError(err)
            ? formatStorageQuotaErrorVi('ghi nhận lần chạy bài tập')
            : 'Chưa lưu được tiến độ vào IndexedDB. Hãy chạy lại một lần nữa.',
        );
      }
      return false;
    } finally {
      if (mountedRef.current) {
        setIsSaving(false);
      }
    }
  };

  const handleRun = async () => {
    if (!canRunInBrowser) return;
    if (draftSaverRef.current?.isDirty()) {
      await draftSaverRef.current.flushNow().catch(() => undefined);
    }
    const client = getSharedPyodideClient();
    const runToken = `${ownerId}-${Date.now()}`;
    activeRunTokenRef.current = runToken;
    setSaveError(null);
    setResult(null);
    setStatus('running');
    const runResult = await client.run({
      code,
      stdin,
      requiredPackages,
      testCases: exercise?.testCases ?? [],
      timeoutMs: 5000,
      ownerId,
      runToken,
    });
    if (!mountedRef.current || activeRunTokenRef.current !== runToken) {
      return;
    }
    if (exercise && onAttemptRecorded && runResult.status === 'completed') {
      const attempt: CodingAttempt = {
        id: `att-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        exerciseId: exercise.id,
        lessonId: exercise.lessonId,
        code,
        passed: runResult.allPassed && runResult.status === 'completed',
        passedTests: runResult.passedCount,
        totalTests: runResult.totalCount,
        stdout: runResult.stdout,
        stderr: runResult.stderr,
        maxHintLevelUsed: hintState.highestLevelRevealed,
        usedSolutionReveal: hintState.usedSolutionReveal,
        durationMs: runResult.durationMs,
        createdAt: new Date().toISOString(),
      };
      if (!(await recordAttempt(attempt, runResult))) {
        if (mountedRef.current) setStatus('error');
        return;
      }
      draftSaverRef.current?.markHydratedValue(code);
    }
    if (!mountedRef.current) return;
    setStatus(runResult.status);
    setResult(runResult);
  };

  const handleStop = () => {
    activeRunTokenRef.current = null;
    getSharedPyodideClient().stop(ownerId);
    setStatus('stopped');
  };

  const handleReset = () => {
    activeRunTokenRef.current = null;
    getSharedPyodideClient().reset(ownerId);
    draftSaverRef.current?.cancelPending();
    userEditedRef.current = false;
    setCode(initialCode);
    setStdin(initialStdin);
    setResult(null);
    setSaveError(null);
    setStatus('idle');
    if (exercise) {
      draftSaverRef.current?.markHydratedValue(initialCode);
      const resetDraftValue = hasPriorAttempt ? initialCode : undefined;
      void saveExerciseDraftCode(exercise.id, exercise.lessonId, resetDraftValue).catch(
        () => undefined,
      );
    }
  };

  const handleRequestHintLevel = (targetLevel: 1 | 2 | 3 | 4 | 5 | 6) => {
    if (examMode) return;
    if (targetLevel === 6) {
      confirmSolutionDialogRef.current?.showModal();
      return;
    }
    setHintState((prev) => revealNextHint(prev, targetLevel, false));
    if (exercise) {
      void recordExerciseHintReveal(exercise.id, exercise.lessonId, targetLevel, false).catch(
        () => {},
      );
    }
  };

  const confirmRevealSolution = () => {
    setHintState((prev) => revealNextHint(prev, 6, true));
    if (exercise) {
      void recordExerciseHintReveal(exercise.id, exercise.lessonId, 6, true).catch(() => {});
    }
    confirmSolutionDialogRef.current?.close();
  };

  const handleVerifyLocalReceipt = async () => {
    if (!exercise || isSaving) return;
    setSaveError(null);
    setResult(null);
    setReceiptFeedback(null);
    const parsed = verifyLocalExerciseReceipt(receiptInput, exercise.id, code);
    if (!parsed.valid) {
      setReceiptFeedback({
        ok: false,
        msg: parsed.errorVi ?? 'Biên lai cục bộ không hợp lệ hoặc không khớp mã nguồn hiện tại.',
      });
      return;
    }

    const total = exercise.testCases.length;
    const verifiedResult: PythonRunResult = {
      status: 'completed',
      stdout: `Đã xác minh biên lai cục bộ (${receiptInput.trim()}): ${total}/${total} test case đạt & chặn toàn bộ negativeMutants.`,
      stderr: '',
      truncated: false,
      testResults: exercise.testCases.map((tc) => ({
        id: tc.id,
        nameVi: tc.nameVi,
        visibility: tc.visibility,
        passed: true,
        error: '',
      })),
      passedCount: total,
      totalCount: total,
      allPassed: true,
      errorHintVi: null,
      durationMs: 1,
    };

    if (onAttemptRecorded) {
      const attempt: CodingAttempt = {
        id: `att-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        exerciseId: exercise.id,
        lessonId: exercise.lessonId,
        code,
        passed: true,
        passedTests: total,
        totalTests: total,
        stdout: verifiedResult.stdout,
        stderr: '',
        maxHintLevelUsed: hintState.highestLevelRevealed,
        usedSolutionReveal: hintState.usedSolutionReveal,
        durationMs: 1,
        createdAt: new Date().toISOString(),
      };
      if (!(await recordAttempt(attempt, verifiedResult))) return;
      draftSaverRef.current?.markHydratedValue(code);
    }
    if (!mountedRef.current) return;
    setStatus('completed');
    setResult(verifiedResult);
    setReceiptFeedback({
      ok: true,
      msg: `Đã xác minh biên lai cục bộ hợp lệ cho ${exercise.id} (${total}/${total} test case đạt).`,
    });
  };

  const visibleHints = exercise ? getVisibleHints(exercise, hintState.highestLevelRevealed) : [];
  const nextHintLevel = Math.min(6, hintState.highestLevelRevealed + 1) as 1 | 2 | 3 | 4 | 5 | 6;
  const hintsShieldedUntilFirstTry =
    independentMode && !examMode && !hasPriorAttempt && result === null;

  const tracebackLineMatch = result?.stderr ? /line\s+(\d+)/i.exec(result.stderr) : null;
  const cleanAriaTitle = titleVi.replace(/`/g, '');

  const stdinField = (
    <div>
      <label
        htmlFor={`stdin-${exercise?.id ?? 'playground'}`}
        className="block text-xs font-medium mb-1"
        style={{ color: 'var(--text-muted)' }}
      >
        Dữ liệu đầu vào Stdin (mỗi dòng cho một lần gọi <code>input()</code>)
      </label>
      <textarea
        id={`stdin-${exercise?.id ?? 'playground'}`}
        value={stdin}
        onChange={(e) => setStdin(e.target.value)}
        spellCheck={false}
        rows={isSplit ? 1 : 2}
        placeholder="Ví dụ:&#10;3&#10;420"
        className="w-full rounded-md border p-2 font-mono text-xs"
        style={{
          backgroundColor: 'var(--bg-code)',
          borderColor: 'var(--border-hairline)',
          color: 'var(--text-primary)',
        }}
      />
    </div>
  );

  const hintLadderBlock = exercise && (
    <div
      className={isSplit ? 'surface-card p-4 space-y-3' : 'border-t pt-3 space-y-2.5'}
      style={{ borderColor: 'var(--border-hairline)' }}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
          Thang gợi ý 6 cấp độ ({hintState.highestLevelRevealed}/6 đã mở)
          {hintState.usedSolutionReveal && (
            <span className="block sm:inline sm:ml-2 font-semibold" style={{ color: 'var(--warning)' }}>
              {hasVariantExercise
                ? '(Đã mở lời giải L6 — lưu vết lâu dài; hãy tự giải bài biến thể với gợi ý <= L4 để khôi phục tính tự lực cho Mastery)'
                : '(Đã mở lời giải L6 — lưu vết lâu dài; bài vẫn đạt để mở khóa bài tiếp theo nhưng bài học này chưa có biến thể khôi phục nên MASTERED tạm khóa)'}
            </span>
          )}
        </div>
        {!examMode && hintState.highestLevelRevealed < 6 && (
          <button
            type="button"
            className="btn-secondary text-xs"
            disabled={hintsShieldedUntilFirstTry}
            onClick={() => {
              if (hintsShieldedUntilFirstTry) return;
              handleRequestHintLevel(nextHintLevel);
            }}
          >
            <HelpCircle size={14} strokeWidth={1.5} aria-hidden="true" />
            <span>
              {hintsShieldedUntilFirstTry
                ? 'Khóa gợi ý cho tới sau lần thử đầu tiên'
                : nextHintLevel === 6
                  ? 'Xem lời giải đối chiếu (L6)'
                  : `Mở gợi ý cấp L${nextHintLevel}`}
            </span>
          </button>
        )}
      </div>

      {hintState.usedSolutionReveal && variantHref && (
        <div className="text-xs">
          <Link href={variantHref} className="study-inline-link">
            Tự giải bài biến thể khôi phục điều kiện MASTERED →
          </Link>
        </div>
      )}

      {hintsShieldedUntilFirstTry && (
        <div
          className="rounded-md border px-3 py-2 text-xs"
          style={{
            backgroundColor: 'var(--accent-soft)',
            borderColor: 'var(--accent)',
            color: 'var(--text-primary)',
          }}
        >
          <strong>Chế độ Tự luyện độc lập (Chống lệ thuộc AI):</strong> Gợi ý L1–L4 tạm khóa cho
          tới khi bạn tự viết code và chạy thử tối thiểu 1 lần.
        </div>
      )}

      {examMode && (
        <div className="text-xs" style={{ color: 'var(--warning)' }}>
          Exam Mode đang bật: toàn bộ gợi ý L1–L6 đã khóa.
        </div>
      )}

      {visibleHints.length > 0 && (
        <div className="space-y-2">
          {visibleHints.map((hint) => (
            <div key={hint.level} className="surface-subtle p-3 text-xs space-y-1">
              <div className="font-semibold" style={{ color: 'var(--text-primary)' }}>
                <MarkdownLesson inline content={hint.labelVi} />
              </div>
              <MarkdownLesson content={hint.contentVi} />
            </div>
          ))}
        </div>
      )}

      <dialog
        ref={confirmSolutionDialogRef}
        aria-label="Xác nhận mở lời giải đối chiếu cấp 6"
        onPointerDown={(e) => {
          dialogPointerDownInsideRef.current = e.target !== confirmSolutionDialogRef.current;
        }}
        onClick={(e) => {
          if (e.target === confirmSolutionDialogRef.current && !dialogPointerDownInsideRef.current) {
            confirmSolutionDialogRef.current?.close();
          }
          dialogPointerDownInsideRef.current = false;
        }}
      >
        <div className="p-5 space-y-4">
          <h3 className="text-base font-semibold m-0">
            Xác nhận xem lời giải đối chiếu (L6)?
          </h3>
          <p className="text-sm m-0" style={{ color: 'var(--text-secondary)' }}>
            Khi mở lời giải L6, hệ thống lưu vết cố định{' '}
            <code>usedSolutionReveal = true</code> cho bài tập này (kể cả sau khi tải lại
            trang): bạn vẫn hoàn thành được bài để đạt{' '}
            <code>{hasVariantExercise ? 'PRACTICED' : 'PRACTICED / ASSESSMENT_PASSED'}</code>{' '}
            {hasVariantExercise ? (
              <>
                nhưng để đạt <code>MASTERED</code> bạn cần tự giải độc lập (chỉ dùng tối đa gợi
                ý L4) trên <strong>bài tập biến thể</strong> của bài học (hoặc giải lại sạch 0 gợi ý sau khi hoàn tất biến thể &amp; thời gian nghỉ).
              </>
            ) : (
              <>
                và mở khóa bài tiếp theo, nhưng bài học này hiện chưa có bài tập biến thể khôi
                phục nên trạng thái <code>MASTERED</code> sẽ bị khóa cho tới khi có biến thể hoặc
                đặt lại tiến độ.
              </>
            )}
          </p>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              className="btn-secondary"
              autoFocus
              onClick={() => confirmSolutionDialogRef.current?.close()}
            >
              Hủy, tự thử tiếp
            </button>
            <button type="button" className="btn-primary" onClick={confirmRevealSolution}>
              Xác nhận mở L6
            </button>
          </div>
        </div>
      </dialog>
    </div>
  );

  const localRuntimeGuidance = !canRunInBrowser && (
    <div
      className="rounded-lg border p-3.5 text-sm space-y-2.5"
      style={{
        backgroundColor: 'var(--warning-soft)',
        borderColor: 'var(--warning)',
        color: 'var(--text-primary)',
      }}
    >
      <div className="text-xs leading-relaxed">
        <strong>Bài thực hành môi trường cục bộ (63/460 bài cần Python/GPU máy trạm):</strong>{' '}
        397/460 bài tập của AI Forge chạy trực tiếp trên trình duyệt; riêng bài này cần thư viện hoặc phần cứng cục bộ nên không hiện nút chạy Web Worker. Nếu bạn đang truy cập từ bản Web, hãy tải kho mã nguồn AI Forge về máy cá nhân đã cài <code>.venv</code>, lưu mã nguồn vào <code>solution.py</code>, chạy lệnh kiểm thử dưới đây trên Windows PowerShell rồi dán biên lai tự kiểm chứng cá nhân vào ô xác nhận (cơ chế đối chiếu SHA-256 giúp tránh dán nhầm file hoặc starter chưa sửa khi tự học, không thay thế thi có giám sát):
      </div>
      {exercise && (
        <div className="space-y-2">
          <CopyablePre
            rawText={`npm.cmd run verify:exercise -- ${exercise.id} solution.py`}
            className="rounded border px-2.5 py-1.5 text-xs font-mono overflow-x-auto m-0"
            style={{ backgroundColor: 'var(--bg-code)', borderColor: 'var(--border-hairline)' }}
          >
            <code>{`npm.cmd run verify:exercise -- ${exercise.id} solution.py`}</code>
          </CopyablePre>
          <div className="space-y-1.5">
            <label
              htmlFor={`local-receipt-${exercise.id}`}
              className="block text-xs font-semibold"
            >
              Biên lai tự kiểm chứng cục bộ (đối chiếu SHA-256 với code trong khung soạn thảo)
            </label>
            <div className="flex flex-wrap gap-2">
              <input
                id={`local-receipt-${exercise.id}`}
                type="text"
                value={receiptInput}
                onChange={(e) => {
                  setReceiptInput(e.target.value);
                  setReceiptFeedback(null);
                }}
                placeholder={`AIFORGE-RECEIPT-V1:${exercise.id}:...`}
                className="flex-1 min-w-[220px] max-w-full rounded-md border px-2.5 py-1.5 font-mono text-xs"
                style={{
                  backgroundColor: 'var(--bg-code)',
                  borderColor: 'var(--border-strong)',
                  color: 'var(--text-primary)',
                }}
              />
              <button
                type="button"
                onClick={handleVerifyLocalReceipt}
                disabled={isSaving}
                className="btn-primary text-xs"
              >
                {isSaving ? 'Đang lưu...' : 'Xác minh biên lai cục bộ'}
              </button>
            </div>
            {receiptFeedback && (
              <div
                role="status"
                className="text-xs font-medium"
                style={{ color: receiptFeedback.ok ? 'var(--success)' : 'var(--danger)' }}
              >
                {receiptFeedback.msg}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );

  const editorAndResultsPane = (
    <div className="practice-editor-pane space-y-3">
      <RuntimeNotice runtime={executionRuntime} compact={isSplit} />
      {saveError && (
        <p role="alert" className="text-sm m-0" style={{ color: 'var(--danger)' }}>
          {saveError}
        </p>
      )}
      {localRuntimeGuidance}

      <div className="ide-editor-shell">
        <div className="ide-toolbar">
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            <h2
              className="text-xs font-medium m-0"
              style={{ color: 'var(--text-secondary)' }}
            >
              <MarkdownLesson inline content={titleVi} />
            </h2>
            {exercise && hasPassedBefore && (
              <span
                className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-semibold"
                style={{ backgroundColor: 'var(--success-soft)', color: 'var(--success)' }}
              >
                <CheckCircle2 size={12} strokeWidth={1.75} aria-hidden="true" />
                <span>Đã vượt qua bài tập này</span>
              </span>
            )}
            <label
              htmlFor={`code-editor-${exercise?.id ?? 'playground'}`}
              className="sr-only"
            >
              Mã nguồn Python 3
            </label>
            {isSplit && (
              <button
                type="button"
                className="btn-secondary text-xs hidden lg:inline-flex"
                onClick={() => setFocusEditor((v) => !v)}
                aria-pressed={focusEditor}
              >
                {focusEditor ? (
                  <>
                    <Minimize2 size={13} strokeWidth={1.5} aria-hidden="true" />
                    <span>Hiện đề bài</span>
                  </>
                ) : (
                  <>
                    <Maximize2 size={13} strokeWidth={1.5} aria-hidden="true" />
                    <span>Tập trung code</span>
                  </>
                )}
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              className="btn-secondary text-xs"
              aria-pressed={!usePlainEditor}
              onClick={() => setUsePlainEditor((v) => !v)}
            >
              {usePlainEditor ? 'Mở Monaco Editor' : 'Dùng khung nhập nhanh'}
            </button>

            {/* Section 04 Contract: Strictly omit browser Run/Stop buttons when !canRunInBrowser */}
            {canRunInBrowser && (
              <>
                <button
                  type="button"
                  onClick={handleRun}
                  disabled={status === 'running' || isSaving}
                  className="btn-primary"
                >
                  <Play size={15} strokeWidth={1.5} aria-hidden="true" />
                  <span>
                    {isSaving ? 'Đang lưu...' : status === 'running' ? 'Đang chạy...' : 'Chạy code'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={handleStop}
                  disabled={status !== 'running' || isSaving}
                  className="btn-secondary"
                >
                  <Square size={14} strokeWidth={1.5} aria-hidden="true" />
                  <span>Dừng</span>
                </button>
              </>
            )}

            <button
              type="button"
              onClick={handleReset}
              disabled={isSaving}
              className="btn-secondary"
            >
              <RotateCcw size={14} strokeWidth={1.5} aria-hidden="true" />
              <span>Đặt lại</span>
            </button>
          </div>
        </div>

        {/* Code Slot — stays mounted across mobile tabs to preserve draft, cursor & undo */}
        <div className="practice-code-slot p-3 space-y-3">
          {usePlainEditor ? (
            <textarea
              id={`code-editor-${exercise?.id ?? 'playground'}`}
              aria-label="Trình soạn thảo mã Python"
              value={code}
              onChange={(e) => handleCodeChange(e.target.value)}
              spellCheck={false}
              rows={isSplit ? 15 : 11}
              className="w-full rounded-md border p-2.5 font-mono text-sm leading-snug"
              style={{
                minBlockSize: isSplit ? '18.25rem' : '14.5rem',
                backgroundColor: 'var(--bg-code)',
                borderColor: 'var(--border-hairline)',
                color: 'var(--text-primary)',
              }}
            />
          ) : (
            <div
              ref={monacoContainerRef}
              data-monaco-theme={isDark ? 'vs-dark' : 'vs'}
              className="rounded-md border overflow-hidden"
              style={{
                borderColor: 'var(--border-hairline)',
                minHeight: isSplit ? '296px' : '248px',
              }}
            >
              <MonacoEditor
                height={isSplit ? '296px' : '248px'}
                defaultLanguage="python"
                path={`aiforge://${exercise?.id ?? ownerId}.py`}
                saveViewState={false}
                theme={isDark ? 'vs-dark' : 'vs'}
                loading={<span role="status" className="p-3 block text-xs">Đang mở trình soạn thảo Monaco…</span>}
                value={code}
                onChange={(val) => handleCodeChange(val ?? '')}
                onMount={(editor) => {
                  if (monacoLayoutCleanupRef.current) {
                    monacoLayoutCleanupRef.current();
                  }
                  monacoEditorRef.current = editor;
                  monacoLayoutCleanupRef.current = attachVisibilityAwareEditorLayout(
                    editor,
                    monacoContainerRef.current,
                  );
                }}
                options={MONACO_EDITOR_OPTIONS}
              />
            </div>
          )}

          {usesStdinByDesign ? (
            stdinField
          ) : (
            <details className="text-xs" style={{ color: 'var(--text-muted)' }}>
              <summary className="cursor-pointer select-none font-medium">
                Mở ô Stdin tùy chọn (bài này chấm trực tiếp qua tham số hàm)
              </summary>
              <div className="pt-2">{stdinField}</div>
            </details>
          )}

          {/* Mobile quick result jump pill when user runs code while on Mã nguồn tab */}
          {isSplit && result && (
            <div
              className="practice-mobile-result-jump rounded-md border px-3 py-2 text-xs"
              style={{
                borderColor: result.allPassed ? 'var(--success)' : 'var(--danger)',
                backgroundColor: result.allPassed ? 'var(--success-soft)' : 'var(--danger-soft)',
              }}
            >
              <span className="font-medium tabular-nums">
                {result.totalCount > 0
                  ? `Kết quả chạy (${result.passedCount}/${result.totalCount})`
                  : `Đã chạy (${result.status})`}
              </span>
              <button
                type="button"
                className="btn-secondary text-xs"
                onClick={() => setMobileTab('result')}
              >
                Xem tab Kết quả →
              </button>
            </div>
          )}
        </div>

        {/* Results Slot — immediately below Editor on Desktop, and dedicated Tab 3 on Mobile */}
        <div className="practice-results-slot">
          {status === 'running' && (
            <div role="status" className="ide-console-idle">
              Đang thực thi mã Python trong Web Worker cô lập (giới hạn an toàn 5.000 ms)…
            </div>
          )}

          {status === 'stopped' && !result && (
            <div
              role="region"
              aria-live="polite"
              aria-label="Kết quả thực thi Python"
              className="p-3.5 border-t text-xs font-mono"
              style={{
                borderColor: 'var(--border-hairline)',
                backgroundColor: 'var(--warning-soft)',
                color: 'var(--text-primary)',
              }}
            >
              Trạng thái: stopped — Đã ngắt tiến trình thực thi theo yêu cầu của bạn.
            </div>
          )}

          {status === 'idle' && !result && (
            <div className="ide-console-idle">
              {canRunInBrowser
                ? exercise
                  ? `Bảng kết quả sẵn sàng · Bấm "Chạy code" để kiểm tra ${exercise.testCases.length} test case ngay tại đây.`
                  : 'Bảng kết quả sẵn sàng · Bấm "Chạy code" để xem Stdout và Traceback.'
                : 'Bảng kết quả cục bộ · Dán biên lai SHA-256 ở trên để xác nhận test case.'}
            </div>
          )}

          {result && (
            <div
              role="region"
              aria-live="polite"
              aria-label="Kết quả thực thi Python"
              className="p-3.5 space-y-3 border-t"
              style={{ borderColor: 'var(--border-hairline)' }}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-medium font-mono tabular-nums" style={{ color: 'var(--text-secondary)' }}>
                  Trạng thái: {result.status} · Thời gian: {result.durationMs} ms
                </span>
                {result.totalCount > 0 && (
                  <span
                    className="font-semibold tabular-nums"
                    style={{ color: result.allPassed ? 'var(--success)' : 'var(--danger)' }}
                  >
                    {result.passedCount}/{result.totalCount} test case đạt
                  </span>
                )}
              </div>

              {result.status === 'timeout' && (
                <div
                  className="rounded-md border px-3 py-2 text-xs"
                  style={{
                    backgroundColor: 'var(--danger-soft)',
                    borderColor: 'var(--danger)',
                    color: 'var(--text-primary)',
                  }}
                >
                  <strong>Quá thời hạn 5.000 ms:</strong> Web Worker đã tự động ngắt để bảo vệ trình duyệt. Hãy kiểm tra điều kiện dừng của vòng lặp <code>while</code> / đệ quy.
                </div>
              )}

              {result.stdout && (
                <div>
                  <div className="text-xs font-medium mb-1" style={{ color: 'var(--text-muted)' }}>
                    Stdout
                  </div>
                  <pre
                    className="rounded-md border p-3 font-mono text-xs overflow-x-auto m-0"
                    style={{
                      backgroundColor: 'var(--bg-code)',
                      borderColor: 'var(--border-hairline)',
                    }}
                  >
                    {result.stdout}
                  </pre>
                </div>
              )}

              {result.stderr && (
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-medium mb-1" style={{ color: 'var(--danger)' }}>
                    <span>Stderr / Traceback bài làm</span>
                    {tracebackLineMatch && (
                      <span className="font-mono">Gợi ý kiểm tra dòng {tracebackLineMatch[1]}</span>
                    )}
                  </div>
                  <pre
                    className="rounded-md border p-3 font-mono text-xs overflow-x-auto m-0"
                    style={{
                      backgroundColor: 'var(--danger-soft)',
                      borderColor: 'var(--danger)',
                      color: 'var(--text-primary)',
                    }}
                  >
                    {result.stderr}
                  </pre>
                </div>
              )}

              {result.errorHintVi && (
                <div
                  className="flex items-start gap-2 rounded-md border p-3 text-sm"
                  style={{
                    backgroundColor: 'var(--warning-soft)',
                    borderColor: 'var(--warning)',
                  }}
                >
                  <AlertTriangle size={16} strokeWidth={1.5} className="shrink-0 mt-0.5" aria-hidden="true" />
                  <div>
                    <div className="font-semibold text-xs mb-0.5">
                      Phân tích lỗi theo quy tắc (Đối chiếu C++ → Python, không tự sinh code hộ)
                    </div>
                    <div className="text-xs">
                      <MarkdownLesson inline content={result.errorHintVi} />
                    </div>
                  </div>
                </div>
              )}

              {result.testResults.length > 0 && (
                <div className="space-y-1.5">
                  <div className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                    Chi tiết Test Cases (hiển thị &amp; test ẩn)
                  </div>
                  {result.testResults.map((tc) => (
                    <div
                      key={tc.id}
                      className="flex items-start justify-between gap-2 rounded-md border px-3 py-2 text-xs"
                      style={{
                        borderColor: tc.passed ? 'var(--success)' : 'var(--danger)',
                        backgroundColor: tc.passed ? 'var(--success-soft)' : 'var(--danger-soft)',
                      }}
                    >
                      <div className="flex items-start gap-2 min-w-0">
                        {tc.passed ? (
                          <CheckCircle2 size={15} strokeWidth={1.75} className="shrink-0 mt-0.5" aria-hidden="true" />
                        ) : (
                          <XCircle size={15} strokeWidth={1.75} className="shrink-0 mt-0.5" aria-hidden="true" />
                        )}
                        <div className="min-w-0">
                          <span className="font-medium">
                            {tc.visibility === 'HIDDEN' ? `[Test ẩn] ${tc.nameVi}` : tc.nameVi}
                          </span>
                          {!tc.passed && tc.error && (
                            <div className="font-mono mt-0.5 opacity-90 break-words">{tc.error}</div>
                          )}
                        </div>
                      </div>
                      <span className="font-semibold shrink-0">{tc.passed ? 'ĐẠT' : 'TRƯỢT'}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {!isSplit && hintLadderBlock}
    </div>
  );

  if (isSplit) {
    return (
      <section
        className="practice-workbench"
        aria-label={cleanAriaTitle}
        data-mobile-tab={mobileTab}
      >
        {/* Mobile 3-Tab Switcher (< 64rem): Preserves DOM state across Đề bài / Mã nguồn / Kết quả */}
        <div
          role="tablist"
          aria-label="Chế độ xem bài tập trên di động"
          className="practice-mobile-tabs"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mobileTab === 'problem'}
            onClick={() => setMobileTab('problem')}
          >
            Đề bài &amp; Gợi ý
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mobileTab === 'code'}
            onClick={() => setMobileTab('code')}
          >
            Mã nguồn
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mobileTab === 'result'}
            onClick={() => setMobileTab('result')}
          >
            Kết quả{result && result.totalCount > 0 ? ` (${result.passedCount}/${result.totalCount})` : ''}
          </button>
        </div>

        <div className="practice-split-grid" data-focus-editor={focusEditor ? 'true' : 'false'}>
          {!focusEditor && (
            <div className="practice-problem-pane space-y-4">
              {problemSlot}
              {hintLadderBlock}
            </div>
          )}
          {editorAndResultsPane}
        </div>
      </section>
    );
  }

  return (
    <section
      className={embeddedInExercise ? 'space-y-3' : 'surface-card p-4 space-y-3'}
      aria-label={cleanAriaTitle}
    >
      {editorAndResultsPane}
    </section>
  );
}
