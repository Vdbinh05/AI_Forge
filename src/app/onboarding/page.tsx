'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, CheckCircle2, Compass, Play } from 'lucide-react';
import type { DiagnosticResult } from '@/types/domain';
import { getAssessmentSpec, getLessonNode } from '@/lib/content/curriculum';
import {
  DIAGNOSTIC_DOMAIN_LABELS_VI,
  scoreDiagnosticAssessment,
  type DiagnosticDomain,
} from '@/lib/diagnostic/scorer';
import { getSharedPyodideClient } from '@/lib/code-runner/pyodideClient';
import { sha256Hex } from '@/lib/code-runner/localReceipt';
import { createDefaultUserProfile, db, ensureInitializedStorage } from '@/lib/storage/db';
import { MarkdownLesson } from '@/components/MarkdownLesson';
import { MathReadinessMicroCheckCard } from '@/components/MathReadinessMicroCheckCard';
import { RemedialDrillClient } from '@/components/RemedialDrillClient';
import {
  DIAGNOSTIC_REINFORCEMENT_DRILLS,
  findMathRemedialByDrillId,
} from '@/components/remedialDrillData';
import { SalamanderIllustration } from '@/components/ForgeMotifs';

const PLACEMENT_LABELS_VI: Record<string, string> = {
  SKIP: 'Bỏ qua (Skip)',
  QUICK_REVIEW: 'Ôn nhanh (Quick Review)',
  FULL_STUDY: 'Học đầy đủ (Full Study)',
  EXTRA_PRACTICE: 'Luyện tập tăng cường (Extra Practice)',
};

export default function OnboardingPage() {
  const diagnosticAssessment = getAssessmentSpec('assess-diag-00');
  const [answers, setAnswers] = useState<Record<string, unknown>>({});
  const [codeInputs, setCodeInputs] = useState<Record<string, string>>(() => {
    const initial: Record<string, string> = {};
    if (diagnosticAssessment) {
      for (const q of diagnosticAssessment.questions) {
        if (q.type === 'CODE_DEBUG' && q.starterCode) {
          initial[q.id] = q.starterCode;
        }
      }
    }
    return initial;
  });
  const [codeFeedback, setCodeFeedback] = useState<
    Record<string, { code: string; passed: boolean; msg: string }>
  >({});
  const [aiHabit, setAiHabit] =
    useState<DiagnosticResult['aiHabitSelfReport']>('frequent');
  const [result, setResult] = useState<DiagnosticResult | null>(null);
  const [queryDrillId, setQueryDrillId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState(false);
  const resultSectionRef = useRef<HTMLElement>(null);
  const shouldScrollResultRef = useRef(false);

  useEffect(() => {
    if (!shouldScrollResultRef.current || !result) return;
    shouldScrollResultRef.current = false;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    requestAnimationFrame(() => {
      resultSectionRef.current?.scrollIntoView({
        behavior: prefersReduced ? 'auto' : 'smooth',
        block: 'start',
      });
      resultSectionRef.current?.focus({ preventScroll: true });
    });
  }, [result]);

  useEffect(() => {
    let active = true;
    void ensureInitializedStorage().then(({ profile: loaded }) => {
      if (!active) return;
      if (typeof window !== 'undefined') {
        const drillParam = new URLSearchParams(window.location.search).get('drill');
        if (
          drillParam &&
          (findMathRemedialByDrillId(drillParam) || DIAGNOSTIC_REINFORCEMENT_DRILLS[drillParam])
        ) {
          setQueryDrillId(drillParam);
        }
      }
      if (loaded.diagnosticResult) {
        setResult(loaded.diagnosticResult);
        setAiHabit(loaded.diagnosticResult.aiHabitSelfReport);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  if (!diagnosticAssessment) {
    return <div>Không tìm thấy dữ liệu bài chẩn đoán đầu vào.</div>;
  }

  const handleRunCodeQuestion = async (questionId: string) => {
    const q = diagnosticAssessment.questions.find((item) => item.id === questionId);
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setSaveError(false);
    setSaving(true);
    try {
      const verifiedCodeAnswers = Object.fromEntries(
        Object.entries(codeFeedback)
          .filter(([id, feedback]) => feedback.passed && feedback.code === codeInputs[id])
          .map(([id, feedback]) => [id, feedback.code]),
      );
      const submittedAnswers = { ...answers, ...verifiedCodeAnswers };
      const computed = scoreDiagnosticAssessment({
        questions: diagnosticAssessment.questions,
        answers: submittedAnswers,
        passedCodeQuestionIds: Object.keys(verifiedCodeAnswers),
        aiHabitSelfReport: aiHabit,
        durationMinutes: 15,
      });

      await db.transaction('rw', db.userProfile, db.assessmentResults, async () => {
        const current = (await db.userProfile.get('learner-primary')) ?? createDefaultUserProfile();
        await db.userProfile.put({
          ...current,
          onboardingCompleted: true,
          diagnosticResult: computed,
          updatedAt: new Date().toISOString(),
        });
        await db.assessmentResults.put({
          id: `res-diag-${crypto.randomUUID()}`,
          assessmentId: 'assess-diag-00',
          score:
            Object.values(computed.domainScores).reduce((a, b) => a + b, 0) /
            Math.max(1, Object.keys(computed.domainScores).length),
          passed: true,
          examMode: true,
          domainBreakdown: computed.domainScores,
          answers: submittedAnswers,
          codeQuestionDigests: Object.fromEntries(
            Object.entries(verifiedCodeAnswers).map(([id, code]) => [id, sha256Hex(code)]),
          ),
          completedAt: computed.completedAt,
        });
      });
      shouldScrollResultRef.current = true;
      setResult(computed);
    } catch {
      setSaveError(true);
    } finally {
      setSaving(false);
    }
  };

  const d1 = result?.domainScores.D1_CPP_LOGIC ?? 0;
  const d2 = result?.domainScores.D2_PY_SYNTAX ?? 0;
  const d3 = result?.domainScores.D3_CODE_REPAIR ?? 0;
  const cppNonBypassTriggered = result !== null && d1 >= 0.75 && (d2 < 0.85 || d3 < 0.85);

  const answeredCount = diagnosticAssessment.questions.filter((q) => {
    if (q.type === 'CODE_DEBUG') {
      return Boolean(codeFeedback[q.id]?.passed && codeFeedback[q.id]?.code === codeInputs[q.id]);
    }
    return answers[q.id] !== undefined;
  }).length;

  return (
    <div className="space-y-6">
      <header className="surface-card p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1.5 max-w-3xl">
          <h1 className="text-2xl font-semibold tracking-tight m-0">
            Chẩn đoán đầu vào (7 Lĩnh vực · Không Exam Bypass từ C++)
          </h1>
          <p className="text-sm m-0 leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            Đánh giá thực chất tư duy C++, cú pháp Python, tự debug traceback, Git/.venv, Toán AI, ML
            và Tiếng Anh kỹ thuật để xếp lộ trình cá nhân trong trần 420 phút/tuần.
          </p>
          <div className="pt-1 text-xs font-mono tabular-nums" style={{ color: 'var(--text-muted)' }}>
            Tiến độ trả lời: <strong>{answeredCount}/{diagnosticAssessment.questions.length}</strong> câu · Thời lượng khuyến nghị ~15 phút
          </div>
        </div>
        <div className="hidden sm:block shrink-0">
          <SalamanderIllustration pose="start" widthPx={92} decorative />
        </div>
      </header>

      {queryDrillId && (
        <section aria-label="Bài bù được chọn từ lộ trình" className="surface-card p-5">
          <RemedialDrillClient drillId={queryDrillId} />
        </section>
      )}

      {saveError && (
        <p role="alert" className="text-sm" style={{ color: 'var(--danger)' }}>
          Chưa lưu được kết quả chẩn đoán. Hãy nộp lại để thử lần nữa.
        </p>
      )}

      {result && (
        <section
          ref={resultSectionRef}
          tabIndex={-1}
          aria-label="Kết quả chẩn đoán đầu vào"
          className="surface-card p-5 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-semibold m-0 flex items-center gap-2">
              <CheckCircle2 size={20} strokeWidth={1.75} style={{ color: 'var(--success)' }} aria-hidden="true" />
              <span>Kết quả chẩn đoán đã lưu</span>
            </h2>
            <span className="text-xs font-mono tabular-nums" style={{ color: 'var(--text-muted)' }}>
              Rủi ro lệ thuộc AI: <strong>{result.aiDependencyRisk}</strong>
            </span>
          </div>

          {cppNonBypassTriggered && (
            <div
              className="rounded-md border p-3 text-sm"
              style={{
                backgroundColor: 'var(--warning-soft)',
                borderColor: 'var(--warning)',
              }}
            >
              <strong>Quy tắc chống nhảy cóc từ nền C++ được kích hoạt:</strong> Điểm logic C++ của
              bạn tốt ({Math.round(d1 * 100)}%), nhưng điểm cú pháp/debug Python (
              {Math.round(d2 * 100)}% / {Math.round(d3 * 100)}%) chưa đạt ngưỡng miễn học. Hệ thống
              vẫn xếp bạn bắt đầu từ <strong>Phase 1 Python Recovery</strong> để tránh hổng nền.
            </div>
          )}

          <div className="table-scroll-container">
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr style={{ backgroundColor: 'var(--bg-subtle)' }}>
                  <th className="p-2.5 text-left border-b">Lĩnh vực</th>
                  <th className="p-2.5 text-left border-b">Điểm</th>
                  <th className="p-2.5 text-left border-b">Quyết định xếp lớp</th>
                </tr>
              </thead>
              <tbody>
                {(Object.keys(DIAGNOSTIC_DOMAIN_LABELS_VI) as DiagnosticDomain[]).map((dom) => (
                  <tr key={dom} className="border-b" style={{ borderColor: 'var(--border-hairline)' }}>
                    <td className="p-2.5 font-medium">{DIAGNOSTIC_DOMAIN_LABELS_VI[dom]}</td>
                    <td className="p-2.5 tabular-nums font-mono">
                      {Math.round((result.domainScores[dom] ?? 0) * 100)}%
                    </td>
                    <td className="p-2.5">
                      {PLACEMENT_LABELS_VI[result.placements[dom] ?? 'FULL_STUDY'] ??
                        result.placements[dom]}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex flex-wrap gap-3">
            <Link href="/roadmap" className="btn-primary no-underline">
              <Compass size={16} strokeWidth={1.5} aria-hidden="true" />
              <span>Xem lộ trình đã cá nhân hóa</span>
            </Link>
            <Link
              href={`/learn/${result.recommendedStartingLessonId}`}
              className="btn-secondary no-underline"
            >
              <span>
                Bắt đầu học:{' '}
                {getLessonNode(result.recommendedStartingLessonId)?.titleVi ??
                  result.recommendedStartingLessonId}{' '}
                ({result.recommendedStartingLessonId})
              </span>
              <ArrowRight size={15} strokeWidth={1.5} aria-hidden="true" />
            </Link>
          </div>
        </section>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="surface-card p-5 space-y-3">
          <h2 className="text-base font-semibold m-0">
            Thói quen dùng AI khi viết code hiện tại
          </h2>
          <label htmlFor="ai-habit-select" className="block text-xs" style={{ color: 'var(--text-secondary)' }}>
            Hãy chọn trung thực mức độ phụ thuộc AI của bạn để lịch học điều chỉnh cường độ luyện tự code:
          </label>
          <select
            id="ai-habit-select"
            value={aiHabit}
            onChange={(e) =>
              setAiHabit(e.target.value as DiagnosticResult['aiHabitSelfReport'])
            }
            className="w-full max-w-md rounded-md border p-2.5 text-sm"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-strong)',
              color: 'var(--text-primary)',
            }}
          >
            <option value="never">Tự viết và tự tra tài liệu chính thức</option>
            <option value="occasional">Thỉnh thoảng hỏi AI giải thích khi kẹt</option>
            <option value="frequent">Thường xuyên dùng AI viết khung code rồi sửa lại</option>
            <option value="always_generate_first">
              Luôn bảo AI sinh code trước vì quên cú pháp Python
            </option>
          </select>
        </div>

        {diagnosticAssessment.questions.map((q, index) => (
          <fieldset key={q.id} className="surface-card p-5 space-y-3">
            <legend className="text-xs font-mono px-1" style={{ color: 'var(--text-muted)' }}>
              Câu {index + 1}/{diagnosticAssessment.questions.length} ·{' '}
              {DIAGNOSTIC_DOMAIN_LABELS_VI[q.domain as DiagnosticDomain] ?? q.domain}
            </legend>
            <MarkdownLesson content={q.promptMarkdownVi} />

            {q.codeSnippet && (
              <pre
                className="rounded-md border p-3 font-mono text-xs overflow-x-auto"
                style={{
                  backgroundColor: 'var(--bg-code)',
                  borderColor: 'var(--border-hairline)',
                }}
              >
                {q.codeSnippet}
              </pre>
            )}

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
                      name={`diag-${q.id}`}
                      checked={answers[q.id] === idx}
                      onChange={() => setAnswers((prev) => ({ ...prev, [q.id]: idx }))}
                      className="mt-1"
                    />
                    <MarkdownLesson inline content={opt} />
                  </label>
                ))}
              </div>
            )}

            {q.type === 'NUMERIC' && (
              <div>
                <label htmlFor={`num-${q.id}`} className="sr-only">
                  Nhập giá trị số
                </label>
                <input
                  id={`num-${q.id}`}
                  type="number"
                  step="any"
                  value={answers[q.id] !== undefined ? String(answers[q.id]) : ''}
                  onChange={(e) =>
                    setAnswers((prev) => ({
                      ...prev,
                      [q.id]: e.target.value === '' ? undefined : Number(e.target.value),
                    }))
                  }
                  placeholder="Nhập đáp án số..."
                  className="rounded-md border px-3 py-2 text-sm font-mono w-48"
                  style={{
                    backgroundColor: 'var(--bg-code)',
                    borderColor: 'var(--border-strong)',
                    color: 'var(--text-primary)',
                  }}
                />
              </div>
            )}

            {q.type === 'CODE_DEBUG' && (
              <div className="space-y-2">
                <textarea
                  rows={6}
                  aria-label={`Mã Python cho câu sửa lỗi ${index + 1}`}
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
          <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
            Đã điền <strong>{answeredCount}/{diagnosticAssessment.questions.length}</strong> câu · Kết quả lưu cục bộ vào IndexedDB và có thể làm lại bất cứ lúc nào.
          </div>
          <button type="submit" disabled={saving} className="btn-primary">
            {saving ? 'Đang chấm & xếp lộ trình...' : 'Nộp bài chẩn đoán & Lưu lộ trình'}
          </button>
        </div>
      </form>

      <MathReadinessMicroCheckCard diagnostic={result} />
    </div>
  );
}
