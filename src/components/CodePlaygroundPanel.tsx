'use client';

import dynamic from 'next/dynamic';
import { useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2, HelpCircle, Play, RotateCcw, Square, XCircle } from 'lucide-react';
import type { CodingAttempt, ExecutionRuntime, Exercise } from '@/types/domain';
import {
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
import { verifyLocalExerciseReceipt } from '@/lib/code-runner/localReceipt';

const MonacoEditor = dynamic(
  async () => {
    const { default: Editor, loader } = await import('@monaco-editor/react');
    loader.config({ paths: { vs: '/monaco/vs' } });
    return Editor;
  },
  { ssr: false },
);

export interface CodePlaygroundPanelProps {
  titleVi: string;
  initialCode: string;
  initialStdin?: string;
  executionRuntime?: ExecutionRuntime;
  requiredPackages?: string[];
  exercise?: Exercise;
  examMode?: boolean;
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
  onAttemptRecorded,
}: CodePlaygroundPanelProps) {
  const [code, setCode] = useState(initialCode);
  const [stdin, setStdin] = useState(initialStdin);
  const [usePlainEditor, setUsePlainEditor] = useState(true);
  const [status, setStatus] = useState<PythonRunnerStatus>('idle');
  const [result, setResult] = useState<PythonRunResult | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [hintState, setHintState] = useState<HintLadderRevealState>(() =>
    createInitialHintState(exercise?.id ?? 'playground'),
  );
  const [receiptInput, setReceiptInput] = useState('');
  const [receiptFeedback, setReceiptFeedback] = useState<{ ok: boolean; msg: string } | null>(null);
  const confirmSolutionDialogRef = useRef<HTMLDialogElement>(null);

  const canRunInBrowser = executionRuntime === 'PYODIDE_BROWSER';

  const recordAttempt = async (attempt: CodingAttempt, runResult: PythonRunResult) => {
    setIsSaving(true);
    try {
      await onAttemptRecorded?.(attempt, runResult);
      return true;
    } catch {
      setSaveError('Chưa lưu được tiến độ. Hãy thử lại để ghi nhận kết quả.');
      return false;
    } finally {
      setIsSaving(false);
    }
  };

  const handleRun = async () => {
    const client = getSharedPyodideClient();
    setSaveError(null);
    setResult(null);
    setStatus('running');
    const runResult = await client.run({
      code,
      stdin,
      requiredPackages,
      testCases: exercise?.testCases ?? [],
      timeoutMs: 5000,
    });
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
        setStatus('error');
        return;
      }
    }
    setStatus(runResult.status);
    setResult(runResult);
  };

  const handleStop = () => {
    getSharedPyodideClient().stop();
    setStatus('stopped');
  };

  const handleReset = () => {
    getSharedPyodideClient().reset();
    setCode(initialCode);
    setStdin(initialStdin);
    setResult(null);
    setSaveError(null);
    setStatus('idle');
  };

  const handleRequestHintLevel = (targetLevel: 1 | 2 | 3 | 4 | 5 | 6) => {
    if (examMode) return;
    if (targetLevel === 6) {
      confirmSolutionDialogRef.current?.showModal();
      return;
    }
    setHintState((prev) => revealNextHint(prev, targetLevel, false));
  };

  const confirmRevealSolution = () => {
    setHintState((prev) => revealNextHint(prev, 6, true));
    confirmSolutionDialogRef.current?.close();
  };

  const handleVerifyLocalReceipt = async () => {
    if (!exercise || isSaving) return;
    setSaveError(null);
    setResult(null);
    setReceiptFeedback(null);
    const parsed = verifyLocalExerciseReceipt(receiptInput, exercise.id);
    if (!parsed.valid) {
      setReceiptFeedback({
        ok: false,
        msg: parsed.errorVi ?? 'Biên lai cục bộ không hợp lệ.',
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
    }
    setStatus('completed');
    setResult(verifiedResult);
    setReceiptFeedback({
      ok: true,
      msg: `Đã xác minh biên lai cục bộ hợp lệ cho ${exercise.id} (${total}/${total} test case đạt).`,
    });
  };

  const visibleHints = exercise ? getVisibleHints(exercise, hintState.highestLevelRevealed) : [];
  const nextHintLevel = Math.min(6, hintState.highestLevelRevealed + 1) as 1 | 2 | 3 | 4 | 5 | 6;

  return (
    <section className="surface-card p-4 space-y-4" aria-label={titleVi}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base font-semibold m-0">{titleVi}</h2>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            className="btn-secondary text-xs"
            onClick={() => setUsePlainEditor((v) => !v)}
          >
            {usePlainEditor ? 'Mở Monaco Editor' : 'Dùng khung nhập nhanh'}
          </button>
          <button
            type="button"
            onClick={handleRun}
            disabled={status === 'running' || !canRunInBrowser}
            className="btn-primary"
          >
            <Play size={15} aria-hidden="true" />
            <span>{isSaving ? 'Đang lưu...' : status === 'running' ? 'Đang chạy...' : 'Chạy code'}</span>
          </button>
          <button
            type="button"
            onClick={handleStop}
            disabled={status !== 'running' || isSaving}
            className="btn-secondary"
          >
            <Square size={15} aria-hidden="true" />
            <span>Dừng</span>
          </button>
          <button type="button" onClick={handleReset} disabled={isSaving} className="btn-secondary">
            <RotateCcw size={15} aria-hidden="true" />
            <span>Đặt lại</span>
          </button>
        </div>
      </div>

      <RuntimeNotice runtime={executionRuntime} />
      {saveError && (
        <p role="alert" className="text-sm" style={{ color: 'var(--danger)' }}>{saveError}</p>
      )}

      {!canRunInBrowser && (
        <div
          className="rounded-md border p-3 text-sm space-y-2.5"
          style={{
            backgroundColor: 'var(--warning-soft)',
            borderColor: 'var(--warning)',
            color: 'var(--text-primary)',
          }}
        >
          <div>
            Bài thực hành này yêu cầu môi trường cục bộ trên Windows 11 (không chạy trong Pyodide trình
            duyệt để đảm bảo trung thực phần cứng). Bạn hãy lưu bài làm vào tệp Python trên máy rồi
            chạy bộ kiểm thử thực tế với negative mutants:
          </div>
          {exercise && (
            <div className="space-y-2 pt-1 border-t" style={{ borderColor: 'var(--border-hairline)' }}>
              <pre
                className="rounded border px-2.5 py-1.5 text-xs font-mono overflow-x-auto m-0"
                style={{ backgroundColor: 'var(--bg-code)', borderColor: 'var(--border-hairline)' }}
              >
                {`npm run verify:exercise -- ${exercise.id} solution.py`}
              </pre>
              <div className="space-y-1.5">
                <label
                  htmlFor={`local-receipt-${exercise.id}`}
                  className="block text-xs font-semibold"
                >
                  Xác nhận kết quả chạy cục bộ (Local Receipt)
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
                    className="flex-1 min-w-[220px] rounded-md border px-2.5 py-1.5 font-mono text-xs"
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
      )}

      {/* Code Editor */}
      <div>
        <label
          htmlFor={`code-editor-${exercise?.id ?? 'playground'}`}
          className="block text-xs font-medium mb-1.5"
          style={{ color: 'var(--text-muted)' }}
        >
          Mã nguồn Python 3
        </label>
        {usePlainEditor ? (
          <textarea
            id={`code-editor-${exercise?.id ?? 'playground'}`}
            aria-label="Trình soạn thảo mã Python"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            spellCheck={false}
            rows={11}
            className="w-full rounded-md border p-3 font-mono text-sm leading-relaxed"
            style={{
              backgroundColor: 'var(--bg-code)',
              borderColor: 'var(--border-strong)',
              color: 'var(--text-primary)',
            }}
          />
        ) : (
          <div
            className="rounded-md border overflow-hidden"
            style={{ borderColor: 'var(--border-strong)', minHeight: '260px' }}
          >
            <MonacoEditor
              height="260px"
              defaultLanguage="python"
              loading={<span role="status">Đang mở trình soạn thảo Monaco…</span>}
              value={code}
              onChange={(val) => setCode(val ?? '')}
              options={{
                minimap: { enabled: false },
                fontSize: 13,
                tabSize: 4,
                scrollBeyondLastLine: false,
                automaticLayout: true,
              }}
            />
          </div>
        )}
      </div>

      {/* Stdin input */}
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
          rows={2}
          placeholder="Ví dụ:&#10;3&#10;420"
          className="w-full rounded-md border p-2 font-mono text-xs"
          style={{
            backgroundColor: 'var(--bg-code)',
            borderColor: 'var(--border-hairline)',
            color: 'var(--text-primary)',
          }}
        />
      </div>

      {/* Execution Results */}
      {result && (
        <div
          role="region"
          aria-live="polite"
          aria-label="Kết quả thực thi Python"
          className="space-y-3 border-t pt-3"
          style={{ borderColor: 'var(--border-hairline)' }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-medium tabular-nums" style={{ color: 'var(--text-secondary)' }}>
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
              <div className="text-xs font-medium mb-1" style={{ color: 'var(--danger)' }}>
                Stderr / Traceback gốc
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
              <AlertTriangle size={16} className="shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <div className="font-semibold text-xs mb-0.5">Gợi ý đọc lỗi tiếng Việt</div>
                <div className="text-xs">
                  <MarkdownLesson inline content={result.errorHintVi} />
                </div>
              </div>
            </div>
          )}

          {result.testResults.length > 0 && (
            <div className="space-y-1.5">
              <div className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                Chi tiết Test Cases (hiển thị & test ẩn)
              </div>
              {result.testResults.map((tc) => (
                <div
                  key={tc.id}
                  className="flex items-start justify-between gap-2 rounded border px-3 py-2 text-xs"
                  style={{
                    borderColor: tc.passed ? 'var(--success)' : 'var(--danger)',
                    backgroundColor: tc.passed ? 'var(--success-soft)' : 'var(--danger-soft)',
                  }}
                >
                  <div className="flex items-start gap-2">
                    {tc.passed ? (
                      <CheckCircle2 size={15} className="shrink-0 mt-0.5" aria-hidden="true" />
                    ) : (
                      <XCircle size={15} className="shrink-0 mt-0.5" aria-hidden="true" />
                    )}
                    <div>
                      <span className="font-medium">
                        {tc.visibility === 'HIDDEN' ? `[Test ẩn] ${tc.nameVi}` : tc.nameVi}
                      </span>
                      {!tc.passed && tc.error && (
                        <div className="font-mono mt-0.5 opacity-90">{tc.error}</div>
                      )}
                    </div>
                  </div>
                  <span className="font-semibold">{tc.passed ? 'ĐẠT' : 'TRƯỢT'}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 6-Level Authored Hint Ladder */}
      {exercise && (
        <div
          className="border-t pt-3 space-y-2.5"
          style={{ borderColor: 'var(--border-hairline)' }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
              Thang gợi ý 6 cấp độ ({hintState.highestLevelRevealed}/6 đã mở)
              {hintState.usedSolutionReveal && (
                <span className="ml-2 font-semibold" style={{ color: 'var(--warning)' }}>
                  (Đã xem L6 — chưa tính giải độc lập cho Mastery)
                </span>
              )}
            </div>
            {!examMode && hintState.highestLevelRevealed < 6 && (
              <button
                type="button"
                className="btn-secondary text-xs"
                onClick={() => handleRequestHintLevel(nextHintLevel)}
              >
                <HelpCircle size={14} aria-hidden="true" />
                <span>
                  {nextHintLevel === 6
                    ? 'Xem lời giải đối chiếu (L6)'
                    : `Mở gợi ý cấp L${nextHintLevel}`}
                </span>
              </button>
            )}
          </div>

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
                    {hint.labelVi}
                  </div>
                  <MarkdownLesson content={hint.contentVi} />
                </div>
              ))}
            </div>
          )}

          <dialog
            ref={confirmSolutionDialogRef}
            aria-label="Xác nhận mở lời giải đối chiếu cấp 6"
            onClick={(e) => {
              if (e.target === confirmSolutionDialogRef.current) {
                confirmSolutionDialogRef.current?.close();
              }
            }}
          >
            <div className="p-5 space-y-4">
              <h3 className="text-base font-semibold m-0">
                Xác nhận xem lời giải đối chiếu (L6)?
              </h3>
              <p className="text-sm m-0" style={{ color: 'var(--text-secondary)' }}>
                Khi mở lời giải L6, hệ thống đánh dấu{' '}
                <code>usedSolutionReveal = true</code>: bạn vẫn chạy thử được code nhưng bài này{' '}
                <strong>chưa được tính giải độc lập</strong> để lên trạng thái{' '}
                <code>MASTERED</code> cho tới khi tự giải lại ở lần thử mới.
              </p>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  className="btn-secondary"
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
      )}
    </section>
  );
}
