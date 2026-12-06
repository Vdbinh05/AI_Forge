'use client';

import dynamic from 'next/dynamic';
import { useEffect, useRef, useState } from 'react';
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
import { db, ensureInitializedStorage, recordExerciseHintReveal } from '@/lib/storage/db';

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
  independentMode?: boolean;
  hasVariantExercise?: boolean;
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
  const [hasPriorAttempt, setHasPriorAttempt] = useState(false);
  const confirmSolutionDialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (!exercise) return;
    let active = true;
    void ensureInitializedStorage()
      .then(async () => {
        const [persisted, priorAttemptsCount] = await Promise.all([
          db.exerciseStates.get(exercise.id),
          db.codingAttempts.where('exerciseId').equals(exercise.id).count(),
        ]);
        if (!active) return;
        if (priorAttemptsCount > 0) {
          setHasPriorAttempt(true);
        }
        if (!persisted) return;
        setHintState((prev) => ({
          ...prev,
          highestLevelRevealed: Math.max(
            prev.highestLevelRevealed,
            persisted.maxHintLevelRevealed,
          ) as HintLadderRevealState['highestLevelRevealed'],
          usedSolutionReveal: prev.usedSolutionReveal || persisted.usedSolutionReveal,
        }));
      })
      .catch(() => {
        // Ignore non-fatal storage read errors in preview environments
      });
    return () => {
      active = false;
    };
  }, [exercise]);

  const canRunInBrowser = executionRuntime === 'PYODIDE_BROWSER';
  const usesStdinByDesign =
    !exercise ||
    Boolean(initialStdin.trim()) ||
    Boolean(exercise.stdinDefault?.trim()) ||
    /\binput\s*\(|sys\.stdin/.test(
      `${exercise.starterCode ?? ''}\n${exercise.referenceSolution ?? ''}\n${code}`,
    );

  const recordAttempt = async (attempt: CodingAttempt, runResult: PythonRunResult) => {
    setIsSaving(true);
    try {
      await onAttemptRecorded?.(attempt, runResult);
      setHasPriorAttempt(true);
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
  const hintsShieldedUntilFirstTry =
    independentMode && !examMode && !hasPriorAttempt && result === null;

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
  );

  const cleanAriaTitle = titleVi.replace(/`/g, '');

  return (
    <section className="surface-card p-4 space-y-4" aria-label={cleanAriaTitle}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base font-semibold m-0">
          <MarkdownLesson inline content={titleVi} />
        </h2>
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
            duyệt để đảm bảo trung thực phần cứng). Bạn hãy dán đúng mã nguồn đã hoàn thiện vào khung
            soạn thảo bên dưới, lưu cùng nội dung vào <code>solution.py</code> rồi chạy kiểm thử thực
            tế với negative mutants:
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
                  Xác nhận kết quả chạy cục bộ (Local Receipt — đối chiếu SHA-256 với code trong khung)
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
                fontLigatures: false,
                scrollBeyondLastLine: false,
                automaticLayout: true,
              }}
            />
          </div>
        )}
      </div>

      {/* Stdin input — visible automatically for playground / input() exercises, collapsible otherwise */}
      {usesStdinByDesign ? (
        stdinField
      ) : (
        <details className="text-xs" style={{ color: 'var(--text-muted)' }}>
          <summary className="cursor-pointer select-none font-medium">
            Mở ô Stdin tùy chọn (bài này chấm trực tiếp qua tham số hàm, không cần nhập Stdin)
          </summary>
          <div className="pt-2">{stdinField}</div>
        </details>
      )}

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
                Stderr / Traceback bài làm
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
                <div className="font-semibold text-xs mb-0.5">
                  Phân tích lỗi thông minh (Rule-based — đối chiếu C++ → Python, không tự sinh code bằng AI)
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
                  {hasVariantExercise
                    ? '(Đã mở L6 — lưu vết lâu dài; hãy tự giải bài biến thể để khôi phục tính tự lực cho Mastery)'
                    : '(Đã mở L6 — lưu vết lâu dài; bài vẫn đạt để mở khóa bài tiếp theo nhưng bài học này chưa có biến thể khôi phục nên MASTERED tạm khóa)'}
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
                <HelpCircle size={14} aria-hidden="true" />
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

          {hintsShieldedUntilFirstTry && (
            <div
              className="rounded border px-3 py-2 text-xs"
              style={{
                backgroundColor: 'var(--accent-soft)',
                borderColor: 'var(--accent)',
                color: 'var(--text-primary)',
              }}
            >
              <strong>Chế độ Tự luyện độc lập (Chống lệ thuộc AI):</strong> Gợi ý L1–L4 tạm khóa cho
              tới khi bạn tự suy nghĩ, viết code và bấm <strong>Chạy code</strong> (hoặc xác minh biên
              lai cục bộ) tối thiểu 1 lần.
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
                Khi mở lời giải L6, hệ thống lưu vết cố định{' '}
                <code>usedSolutionReveal = true</code> cho bài tập này (kể cả sau khi tải lại
                trang): bạn vẫn hoàn thành được bài để đạt{' '}
                <code>{hasVariantExercise ? 'PRACTICED' : 'PRACTICED / ASSESSMENT_PASSED'}</code>{' '}
                {hasVariantExercise ? (
                  <>
                    nhưng để đạt <code>MASTERED</code> bạn cần tự giải độc lập (chỉ dùng tối đa gợi
                    ý L4) trên <strong>bài tập biến thể</strong> của kỹ năng này.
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
