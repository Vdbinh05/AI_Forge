'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { liveQuery } from 'dexie';
import { ArrowLeft, CheckCircle2, Play, ShieldAlert, XCircle } from 'lucide-react';
import { GRAPH_ASSESSMENTS, GRAPH_LESSONS, type AssessmentSpec } from '@/lib/content/curriculum';
import type { GradedAssessmentOutcome } from '@/lib/assessments/mastery';
import { getMissingPrerequisites } from '@/lib/curriculum/prerequisites';
import { getSharedPyodideClient } from '@/lib/code-runner/pyodideClient';
import { saveMasterySubmission } from '@/lib/storage/assessmentProgress';
import { readCurriculumProgress } from '@/lib/storage/curriculumProgress';
import { SalamanderIllustration } from '@/components/ForgeMotifs';
import { MarkdownLesson } from '@/components/MarkdownLesson';

export function AssessmentRunnerClient({
  assessmentId,
  spec,
}: {
  assessmentId: string;
  spec: AssessmentSpec | null;
}) {
  const graphNode = GRAPH_ASSESSMENTS.find((a) => a.id === assessmentId);

  const [answers, setAnswers] = useState<Record<string, unknown>>({});
  const [codeInputs, setCodeInputs] = useState<Record<string, string>>(() => {
    const initialCode: Record<string, string> = {};
    if (spec) {
      for (const q of spec.questions) {
        if (q.type === 'CODE_DEBUG' && q.starterCode) {
          initialCode[q.id] = q.starterCode;
        }
      }
    }
    return initialCode;
  });
  const [codeFeedback, setCodeFeedback] = useState<
    Record<string, { code: string; passed: boolean; msg: string }>
  >({});
  const [completedRefIds, setCompletedRefIds] = useState<ReadonlySet<string> | null>(null);
  const [submitMessage, setSubmitMessage] = useState('');
  const [outcome, setOutcome] = useState<GradedAssessmentOutcome | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const outcomeSectionRef = useRef<HTMLElement>(null);
  const shouldScrollOutcomeRef = useRef(false);

  useEffect(() => {
    const subscription = liveQuery(readCurriculumProgress).subscribe({
      next: (snapshot) => setCompletedRefIds(snapshot.completedRefIds),
      error: () => setSubmitMessage('Không thể đọc tiến độ đã lưu. Hãy tải lại trang để thử lại.'),
    });
    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!shouldScrollOutcomeRef.current || !outcome) return;
    shouldScrollOutcomeRef.current = false;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    outcomeSectionRef.current?.scrollIntoView({
      behavior: prefersReduced ? 'auto' : 'smooth',
      block: 'start',
    });
    outcomeSectionRef.current?.focus({ preventScroll: true });
  }, [outcome]);

  if (!spec) {
    return (
      <div className="space-y-4">
        <Link
          href="/assessments"
          className="text-xs font-medium no-underline hover:underline"
          style={{ color: 'var(--accent)' }}
        >
          ← Quay lại danh sách kiểm tra
        </Link>
        <h1 className="text-xl font-semibold m-0">
          {graphNode?.titleVi ?? `Bài kiểm tra ${assessmentId}`}
        </h1>
        <div className="surface-card p-5 text-sm" style={{ color: 'var(--text-secondary)' }}>
          Cổng kiểm tra này thuộc bản đồ kiến thức tổng thể và chưa có tệp đề tương tác trên đĩa.
        </div>
      </div>
    );
  }

  const handleRunCodeQuestion = async (questionId: string) => {
    const q = spec.questions.find((item) => item.id === questionId);
    if (!q) return;
    const code = codeInputs[questionId] ?? q.starterCode ?? '';
    const runResult = await getSharedPyodideClient().run({
      code,
      requiredPackages: q.requiredPackages ?? [],
      testCases: q.testCases ?? [],
      timeoutMs: 5000,
    });
    const ok = runResult.allPassed && runResult.status === 'completed';
    setCodeFeedback((prev) => ({
      ...prev,
      [questionId]: {
        code,
        passed: ok,
        msg: ok
          ? `Đạt ${runResult.passedCount}/${runResult.totalCount} test cases.`
          : runResult.stderr ||
            runResult.testResults.find((t) => !t.passed)?.error ||
            'Chưa đạt test.',
      },
    }));
  };

  const missingPrerequisites = getMissingPrerequisites(spec.id, completedRefIds ?? new Set());
  const isReady = completedRefIds !== null && missingPrerequisites.length === 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setSubmitMessage('');
    try {
      const verifiedCodeAnswers = Object.fromEntries(
        spec.questions
          .filter(
            (question) =>
              question.type === 'CODE_DEBUG' &&
              codeFeedback[question.id]?.passed &&
              codeFeedback[question.id]?.code === codeInputs[question.id],
          )
          .map((question) => [question.id, codeInputs[question.id]]),
      );
      const result = await saveMasterySubmission({
        assessment: spec,
        answers: { ...answers, ...verifiedCodeAnswers },
        passedCodeQuestionIds: Object.keys(verifiedCodeAnswers),
      });
      if (!result.outcome) {
        setOutcome(null);
        setSubmitMessage('Tiến độ vừa thay đổi. Hãy hoàn thành các mục tiên quyết để nộp bài.');
        return;
      }
      shouldScrollOutcomeRef.current = true;
      setOutcome(result.outcome);
    } catch {
      setSubmitMessage('Chưa thể lưu kết quả. Vui lòng nộp lại bài kiểm tra.');
    } finally {
      setSubmitting(false);
    }
  };

  const answeredCount = spec.questions.filter((q) => {
    if (q.type === 'CODE_DEBUG') {
      return Boolean(codeFeedback[q.id]?.passed && codeFeedback[q.id]?.code === codeInputs[q.id]);
    }
    if (q.type === 'MULTI_SELECT') {
      return Array.isArray(answers[q.id]) && (answers[q.id] as number[]).length > 0;
    }
    if (q.type === 'RUBRIC_SELF_REVIEW') {
      return typeof answers[q.id] === 'string' && (answers[q.id] as string).trim().length > 0;
    }
    return answers[q.id] !== undefined;
  }).length;

  return (
    <div className="space-y-5 max-w-4xl">
      <header className="space-y-1.5">
        <Link
          href="/assessments"
          className="text-xs font-medium no-underline hover:underline"
          style={{ color: 'var(--accent)' }}
        >
          <ArrowLeft size={13} strokeWidth={1.5} className="inline mr-1" aria-hidden="true" />
          Quay lại danh sách kiểm tra
        </Link>
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h1 className="text-2xl font-semibold tracking-tight m-0">{spec.titleVi}</h1>
          {isReady && (
            <span className="text-xs font-mono tabular-nums" style={{ color: 'var(--text-muted)' }}>
              Đã hoàn thành {answeredCount}/{spec.questions.length} câu
            </span>
          )}
        </div>
        <p className="text-sm m-0" style={{ color: 'var(--text-secondary)' }}>
          <MarkdownLesson inline content={spec.descriptionVi} />
        </p>
      </header>

      {spec.examModeDefault && (
        <div
          className="flex items-start gap-2.5 rounded-md border p-3 text-xs"
          style={{
            backgroundColor: 'var(--warning-soft)',
            borderColor: 'var(--warning)',
          }}
        >
          <ShieldAlert size={16} strokeWidth={1.5} className="shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <strong>Exam Mode đang bật:</strong> Toàn bộ gợi ý L1–L6 và trợ giúp ngoài đều bị khóa.
            Ngưỡng đạt: <strong>{Math.round(spec.passThreshold * 100)}%</strong> (kèm điều kiện giải đúng 100% câu lập trình).
          </div>
        </div>
      )}

      {submitMessage && (
        <p role="alert" className="text-sm" style={{ color: 'var(--danger)' }}>
          {submitMessage}
        </p>
      )}

      {!isReady && (
        <section aria-label="Điều kiện tiên quyết" className="surface-card p-5 space-y-2 text-sm">
          {completedRefIds === null ? (
            <p role="status" className="m-0">Đang kiểm tra tiến độ đã lưu…</p>
          ) : (
            <>
              <h2 className="text-base font-semibold m-0">Xem trước bài kiểm tra</h2>
              <p className="m-0" style={{ color: 'var(--text-secondary)' }}>
                Hoàn thành các mục tiên quyết sau để mở khóa bài kiểm tra chính thức và lưu kết quả:
              </p>
              <ul className="pl-5 space-y-1">
                {missingPrerequisites.map((requirement) => (
                  <li key={requirement.id}>
                    <Link href={requirement.href} style={{ color: 'var(--accent)' }}>
                      {requirement.titleVi}
                    </Link>
                  </li>
                ))}
              </ul>
              <div className="pt-1">
                <Link href="/roadmap" className="study-inline-link">
                  Xem thứ tự học trong lộ trình →
                </Link>
              </div>
            </>
          )}
        </section>
      )}

      {outcome && isReady && (
        <section
          ref={outcomeSectionRef}
          tabIndex={-1}
          className="surface-card p-5 space-y-3"
          aria-label="Kết quả bài kiểm tra"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              {outcome.passed ? (
                <CheckCircle2
                  size={20}
                  strokeWidth={1.75}
                  style={{ color: 'var(--success)' }}
                  aria-hidden="true"
                />
              ) : (
                <XCircle
                  size={20}
                  strokeWidth={1.75}
                  style={{ color: 'var(--danger)' }}
                  aria-hidden="true"
                />
              )}
              <h2 className="text-lg font-semibold m-0 tabular-nums">
                Điểm số: {Math.round(outcome.score * 100)}% —{' '}
                {outcome.passed ? 'ĐẠT CỔNG MASTERY' : 'CHƯA ĐẠT (CẦN ÔN LẠI)'}
              </h2>
            </div>
            {/* Mascot stamp shown strictly when Mastery Gate is genuinely passed */}
            {outcome.passed && (
              <SalamanderIllustration pose="stamp" widthPx={76} decorative />
            )}
          </div>

          {outcome.codeDebugGateFailed && (
            <div
              role="alert"
              className="rounded-md border p-3 text-xs font-medium"
              style={{
                borderColor: 'var(--danger)',
                backgroundColor: 'var(--danger-soft)',
                color: 'var(--text-primary)',
              }}
            >
              Chưa đạt điều kiện bắt buộc: Bạn mới vượt qua {outcome.codeDebugPassedCount}/
              {outcome.codeDebugTotal} câu lập trình/sửa lỗi (<code>CODE_DEBUG</code>). Mọi Mastery Gate
              bắt buộc giải đúng toàn bộ câu <code>CODE_DEBUG</code> để tránh qua cổng bằng mẹo trắc nghiệm.
            </div>
          )}

          <div className="space-y-2">
            {outcome.details.map((d, i) => (
              <div
                key={d.questionId}
                className="rounded-md border p-2.5 text-xs"
                style={{
                  borderColor: d.correct ? 'var(--success)' : 'var(--danger)',
                  backgroundColor: d.correct ? 'var(--success-soft)' : 'var(--danger-soft)',
                }}
              >
                <strong>
                  Câu {i + 1}: {d.correct ? 'Đúng' : 'Sai'}
                </strong>{' '}
                — <MarkdownLesson inline content={d.explanationVi} />
              </div>
            ))}
          </div>

          {!outcome.passed && (
            <div
              className="rounded-md border p-3.5 text-xs space-y-2"
              style={{
                borderColor: 'var(--border-hairline)',
                backgroundColor: 'var(--bg-subtle)',
              }}
            >
              <div className="font-semibold" style={{ color: 'var(--text-primary)' }}>
                Ôn lại kiến thức liên quan trước khi thi lại:
              </div>
              <div className="flex flex-wrap gap-2">
                {GRAPH_LESSONS.filter((l) => l.phaseId === spec.phaseId)
                  .slice(0, 3)
                  .map((lesson) => (
                    <Link key={lesson.id} href={`/learn/${lesson.id}`} className="btn-secondary text-xs no-underline">
                      Ôn bài {lesson.id}
                    </Link>
                  ))}
                <Link href="/practice" className="btn-secondary text-xs no-underline">
                  Luyện bài tập bổ trợ (/practice)
                </Link>
              </div>
            </div>
          )}
        </section>
      )}

      {isReady && (
        <form onSubmit={handleSubmit} className="space-y-4">
          {spec.questions.map((q, index) => (
            <fieldset key={q.id} className="surface-card p-5 space-y-3">
              <legend className="text-xs font-mono px-1" style={{ color: 'var(--text-muted)' }}>
                Câu {index + 1}/{spec.questions.length} · {q.type}
              </legend>
              <MarkdownLesson content={q.promptMarkdownVi} />

              {q.type === 'SINGLE_CHOICE' && q.optionsVi && (
                <div className="space-y-2">
                  {q.optionsVi.map((opt, idx) => (
                    <label
                      key={idx}
                      className="flex items-start gap-2.5 rounded-md border p-2.5 text-sm cursor-pointer"
                      style={{
                        borderColor:
                          answers[q.id] === idx ? 'var(--accent)' : 'var(--border-hairline)',
                        backgroundColor:
                          answers[q.id] === idx ? 'var(--accent-soft)' : 'transparent',
                      }}
                    >
                      <input
                        type="radio"
                        name={`q-${q.id}`}
                        checked={answers[q.id] === idx}
                        onChange={() => setAnswers((p) => ({ ...p, [q.id]: idx }))}
                        className="mt-1"
                      />
                      <MarkdownLesson inline content={opt} />
                    </label>
                  ))}
                </div>
              )}

              {q.type === 'MULTI_SELECT' && q.optionsVi && (
                <div className="space-y-2">
                  {q.optionsVi.map((opt, idx) => {
                    const arr = Array.isArray(answers[q.id]) ? (answers[q.id] as number[]) : [];
                    const checked = arr.includes(idx);
                    return (
                      <label
                        key={idx}
                        className="flex items-start gap-2.5 rounded-md border p-2.5 text-sm cursor-pointer"
                        style={{
                          borderColor: checked ? 'var(--accent)' : 'var(--border-hairline)',
                          backgroundColor: checked ? 'var(--accent-soft)' : 'transparent',
                        }}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={(e) => {
                            const next = e.target.checked
                              ? [...arr, idx]
                              : arr.filter((n) => n !== idx);
                            setAnswers((p) => ({ ...p, [q.id]: next }));
                          }}
                          className="mt-1"
                        />
                        <MarkdownLesson inline content={opt} />
                      </label>
                    );
                  })}
                </div>
              )}

              {q.type === 'NUMERIC' && (
                <input
                  type="number"
                  step="any"
                  aria-label={`Đáp án số cho câu ${index + 1}`}
                  value={answers[q.id] !== undefined ? String(answers[q.id]) : ''}
                  onChange={(e) =>
                    setAnswers((p) => ({
                      ...p,
                      [q.id]: e.target.value === '' ? undefined : Number(e.target.value),
                    }))
                  }
                  className="rounded-md border px-3 py-2 text-sm font-mono w-48"
                  style={{
                    backgroundColor: 'var(--bg-code)',
                    borderColor: 'var(--border-strong)',
                    color: 'var(--text-primary)',
                  }}
                />
              )}

              {q.type === 'RUBRIC_SELF_REVIEW' && (
                <div className="space-y-2">
                  <textarea
                    rows={3}
                    aria-label={`Giải thích tự viết câu ${index + 1}`}
                    value={typeof answers[q.id] === 'string' ? (answers[q.id] as string) : ''}
                    onChange={(e) => setAnswers((p) => ({ ...p, [q.id]: e.target.value }))}
                    placeholder="Viết giải thích bằng tiếng Việt rõ ràng (>= 40 ký tự, nêu cơ chế và lý do kỹ thuật)..."
                    className="w-full rounded-md border p-2.5 text-sm"
                    style={{
                      backgroundColor: 'var(--bg-code)',
                      borderColor: 'var(--border-strong)',
                      color: 'var(--text-primary)',
                    }}
                  />
                  {q.rubricChecklistVi && (
                    <details className="text-xs" style={{ color: 'var(--text-muted)' }}>
                      <summary className="cursor-pointer select-none font-medium">
                        Tiêu chí tự đối chiếu (mở để rà lại sau khi tự viết)
                      </summary>
                      <ul className="m-0 mt-1.5 pl-5 space-y-1">
                        {q.rubricChecklistVi.map((r, i) => (
                          <li key={i}>
                            <MarkdownLesson inline content={r} />
                          </li>
                        ))}
                      </ul>
                    </details>
                  )}
                </div>
              )}

              {q.type === 'CODE_DEBUG' && (
                <div className="space-y-2">
                  <textarea
                    rows={7}
                    aria-label={`Mã Python cho câu ${index + 1}`}
                    value={codeInputs[q.id] ?? ''}
                    onChange={(e) => setCodeInputs((p) => ({ ...p, [q.id]: e.target.value }))}
                    className="w-full rounded-md border p-3 font-mono text-sm"
                    style={{
                      backgroundColor: 'var(--bg-code)',
                      borderColor: 'var(--border-strong)',
                      color: 'var(--text-primary)',
                    }}
                  />
                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() => handleRunCodeQuestion(q.id)}
                      className="btn-secondary text-xs"
                    >
                      <Play size={14} strokeWidth={1.5} aria-hidden="true" />
                      <span>Chạy &amp; Kiểm tra Test Case</span>
                    </button>
                    {(() => {
                      const fb = codeFeedback[q.id];
                      if (!fb || fb.code !== codeInputs[q.id]) return null;
                      return (
                        <span
                          className="text-xs font-medium"
                          style={{
                            color: fb.passed ? 'var(--success)' : 'var(--danger)',
                          }}
                        >
                          {fb.msg}
                        </span>
                      );
                    })()}
                  </div>
                </div>
              )}
            </fieldset>
          ))}

          <div className="surface-card p-4 flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs font-mono tabular-nums" style={{ color: 'var(--text-muted)' }}>
              Đã làm {answeredCount}/{spec.questions.length} câu
            </span>
            <button type="submit" disabled={submitting} className="btn-primary">
              {submitting ? 'Đang chấm bài...' : 'Nộp bài kiểm tra & Lưu kết quả'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
