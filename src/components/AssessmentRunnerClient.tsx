'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, CheckCircle2, Play, ShieldAlert } from 'lucide-react';
import {
  GRAPH_ASSESSMENTS,
  GRAPH_LESSONS,
  GRAPH_PROJECTS,
  type AssessmentSpec,
} from '@/lib/content/curriculum';
import {
  aggregateSkillEvidence,
  computeLessonMasteryState,
  gradeAssessmentSubmission,
  type GradedAssessmentOutcome,
} from '@/lib/assessments/mastery';
import { getSharedPyodideClient } from '@/lib/code-runner/pyodideClient';
import { db, ensureInitializedStorage } from '@/lib/storage/db';
import { MarkdownLesson } from '@/components/MarkdownLesson';

export function AssessmentRunnerClient({
  assessmentId,
  spec,
  exerciseIdsBySkill,
  exerciseIdsByLesson,
}: {
  assessmentId: string;
  spec: AssessmentSpec | null;
  exerciseIdsBySkill: Record<string, string[]>;
  exerciseIdsByLesson: Record<string, string[]>;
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
    Record<string, { passed: boolean; msg: string }>
  >({});
  const [passedCodeIds, setPassedCodeIds] = useState<string[]>([]);
  const [outcome, setOutcome] = useState<GradedAssessmentOutcome | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const outcomeSectionRef = useRef<HTMLElement>(null);
  const shouldScrollOutcomeRef = useRef(false);

  useEffect(() => {
    void ensureInitializedStorage();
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
        <h1 className="text-xl font-bold m-0">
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
      testCases: q.testCases ?? [],
      timeoutMs: 5000,
    });
    const ok = runResult.allPassed && runResult.status === 'completed';
    setCodeFeedback((prev) => ({
      ...prev,
      [questionId]: {
        passed: ok,
        msg: ok
          ? `Đạt ${runResult.passedCount}/${runResult.totalCount} test cases.`
          : runResult.stderr ||
            runResult.testResults.find((t) => !t.passed)?.error ||
            'Chưa đạt test.',
      },
    }));
    if (ok) {
      setPassedCodeIds((prev) => Array.from(new Set([...prev, questionId])));
      setAnswers((prev) => ({ ...prev, [questionId]: code }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const graded = gradeAssessmentSubmission({
        assessment: spec,
        answers,
        passedCodeQuestionIds: passedCodeIds,
      });

      await db.assessmentResults.put({
        id: `res-${spec.id}-${Date.now()}`,
        assessmentId: spec.id,
        score: graded.score,
        passed: graded.passed,
        examMode: spec.examModeDefault,
        domainBreakdown: graded.domainBreakdown,
        answers,
        completedAt: new Date().toISOString(),
      });

      if (graded.passed) {
        const allAttempts = await db.codingAttempts.toArray();
        const phaseLessons = GRAPH_LESSONS.filter((l) => l.phaseId === spec.phaseId).map(
          (l) => l.id,
        );
        for (const lid of phaseLessons) {
          const existing = await db.lessonProgress.get(lid);
          const attemptsForLesson = allAttempts.filter((a) => a.lessonId === lid);
          const requiredIds = exerciseIdsByLesson[lid] ?? [];
          const nextState = computeLessonMasteryState({
            viewedAt: existing?.viewedAt ?? new Date().toISOString(),
            completedReading: existing?.completedReading ?? false,
            attemptsForLesson,
            requiredExerciseIds: requiredIds,
            passedGateAssessment: true,
          });
          await db.lessonProgress.put({
            lessonId: lid,
            masteryState: nextState,
            viewedAt: existing?.viewedAt ?? new Date().toISOString(),
            completedReading: existing?.completedReading ?? false,
            bookmarked: existing?.bookmarked ?? false,
            noteMarkdown: existing?.noteMarkdown ?? '',
            passedExerciseIds: existing?.passedExerciseIds ?? [],
            independentSolveExerciseIds: existing?.independentSolveExerciseIds ?? [],
            lastScore: graded.score,
            updatedAt: new Date().toISOString(),
          });
        }
      }

      const [allAttempts, allResults, completedProj] = await Promise.all([
        db.codingAttempts.toArray(),
        db.assessmentResults.toArray(),
        db.completedProjects.toArray(),
      ]);
      const completedProjIds = completedProj.map((p) => p.id);
      for (const skillId of spec.skillIds) {
        const linkedExIds = exerciseIdsBySkill[skillId] ?? [];
        const linkedAssessIds = GRAPH_ASSESSMENTS.filter((ga) =>
          ga.skillIds.includes(skillId),
        ).map((ga) => ga.id);
        const linkedProjIds = GRAPH_PROJECTS.filter((gp) => gp.skillIds.includes(skillId)).map(
          (gp) => gp.id,
        );

        const evidence = aggregateSkillEvidence({
          skillId,
          attempts: allAttempts,
          assessmentResults: allResults,
          completedProjectIds: completedProjIds,
          linkedExerciseIds: linkedExIds,
          linkedAssessmentIds: linkedAssessIds.length > 0 ? linkedAssessIds : [spec.id],
          linkedProjectIds: linkedProjIds,
        });
        await db.skillEvidence.put(evidence);
      }

      if (graded.passed) {
        const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
        await db.reviewSchedules.put({
          id: `rev-${spec.id}`,
          itemId: spec.id,
          itemType: 'LESSON',
          titleVi: `Ôn tập lại kiến thức: ${spec.titleVi}`,
          dueAt: tomorrow,
          intervalDays: 1,
          easeFactor: 2.5,
          repetitions: 1,
          lapses: 0,
          lastReviewedAt: new Date().toISOString(),
        });
      }

      shouldScrollOutcomeRef.current = true;
      setOutcome(graded);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/assessments"
          className="text-xs font-medium no-underline hover:underline"
          style={{ color: 'var(--accent)' }}
        >
          <ArrowLeft size={13} className="inline mr-1" aria-hidden="true" />
          Quay lại danh sách kiểm tra
        </Link>
        <h1 className="text-2xl font-bold tracking-tight mt-1 m-0">{spec.titleVi}</h1>
        <p className="text-sm mt-1 m-0" style={{ color: 'var(--text-secondary)' }}>
          <MarkdownLesson inline content={spec.descriptionVi} />
        </p>
      </div>

      {spec.examModeDefault && (
        <div
          className="flex items-start gap-2 rounded-md border p-3 text-sm"
          style={{
            backgroundColor: 'var(--warning-soft)',
            borderColor: 'var(--warning)',
          }}
        >
          <ShieldAlert size={18} className="shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <strong>Exam Mode đang bật:</strong> Toàn bộ gợi ý L1–L6 và AI Mentor đều bị khóa.
            Ngưỡng đạt: <strong>{Math.round(spec.passThreshold * 100)}%</strong>.
          </div>
        </div>
      )}

      {outcome && (
        <section
          ref={outcomeSectionRef}
          tabIndex={-1}
          className="surface-card p-5 space-y-3"
          aria-label="Kết quả bài kiểm tra"
        >
          <div className="flex items-center gap-2">
            <CheckCircle2
              size={20}
              style={{ color: outcome.passed ? 'var(--success)' : 'var(--danger)' }}
              aria-hidden="true"
            />
            <h2 className="text-lg font-bold m-0 tabular-nums">
              Điểm số: {Math.round(outcome.score * 100)}% —{' '}
              {outcome.passed ? 'ĐẠT CỔNG MASTERY' : 'CHƯA ĐẠT (CẦN ÔN LẠI)'}
            </h2>
          </div>
          {outcome.codeDebugGateFailed && (
            <div
              role="alert"
              className="rounded border p-2.5 text-xs font-medium"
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
                className="rounded border p-2.5 text-xs"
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
              className="rounded border p-3 text-xs space-y-2"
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
                    className="flex items-start gap-2.5 rounded border p-2.5 text-sm cursor-pointer"
                    style={{
                      borderColor:
                        answers[q.id] === idx ? 'var(--accent)' : 'var(--border-hairline)',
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
                      className="flex items-start gap-2.5 rounded border p-2.5 text-sm cursor-pointer"
                      style={{
                        borderColor: checked ? 'var(--accent)' : 'var(--border-hairline)',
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
                  rows={6}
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
                    <Play size={14} aria-hidden="true" />
                    <span>Chạy &amp; Kiểm tra Test Case</span>
                  </button>
                  {(() => {
                    const fb = codeFeedback[q.id];
                    if (!fb) return null;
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

        <button type="submit" disabled={submitting} className="btn-primary">
          {submitting ? 'Đang chấm bài...' : 'Nộp bài kiểm tra & Lưu kết quả'}
        </button>
      </form>
    </div>
  );
}
