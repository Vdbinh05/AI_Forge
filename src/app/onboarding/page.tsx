'use client';

import { useEffect, useId, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, CheckCircle2, Compass, LayoutDashboard, Play, Square } from 'lucide-react';
import type { DiagnosticResult, LearningPath } from '@/types/domain';
import { getAssessmentSpec, getLessonNode } from '@/lib/content/curriculum';
import {
  DIAGNOSTIC_DOMAIN_LABELS_VI,
  resolveDiagnosticRecommendedLesson,
  scoreDiagnosticAssessment,
  type DiagnosticDomain,
} from '@/lib/diagnostic/scorer';
import {
  MAX_WEEKLY_BUDGET_MINUTES,
  MIN_WEEKLY_BUDGET_MINUTES,
  resolveActiveLearningPath,
} from '@/lib/scheduling/planner';
import { getSharedPyodideClient } from '@/lib/code-runner/pyodideClient';
import { sha256Hex } from '@/lib/code-runner/localReceipt';
import { readCurriculumProgress } from '@/lib/storage/curriculumProgress';
import {
  db,
  ensureInitializedStorage,
  formatStorageQuotaErrorVi,
  isQuotaExceededError,
  recordStudySessionActivity,
  subscribeLiveQueryWhenVisible,
  updateUserProfile,
} from '@/lib/storage/db';
import { sanitizeAssessmentAnswersForExport } from '@/lib/storage/backup';
import { LEARNING_PATH_META_VI } from '@/components/adaptiveScheduleUi';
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
  const rawUid = useId();
  const ownerId = useMemo(
    () => `onboarding-${rawUid.replace(/[^a-zA-Z0-9_-]/g, '')}`,
    [rawUid],
  );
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
  const [runningQuestionId, setRunningQuestionId] = useState<string | null>(null);
  const [learningPath, setLearningPath] = useState<LearningPath>('AI_ENGINEER');
  const [weeklyBudget, setWeeklyBudget] = useState<number>(420);
  const [setupSavedNotice, setSetupSavedNotice] = useState('');
  const [completedRefIds, setCompletedRefIds] = useState<ReadonlySet<string>>(new Set());
  const [aiHabit, setAiHabit] =
    useState<DiagnosticResult['aiHabitSelfReport']>('frequent');
  const [result, setResult] = useState<DiagnosticResult | null>(null);
  const [queryDrillId, setQueryDrillId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const mountedRef = useRef(true);
  const activeRunTokenRef = useRef<string | null>(null);
  const runSeqRef = useRef(0);
  const submitLockRef = useRef(false);
  const resultSectionRef = useRef<HTMLElement>(null);
  const shouldScrollResultRef = useRef(false);

  useEffect(() => {
    mountedRef.current = true;
    const release = getSharedPyodideClient().acquireConsumer(ownerId);
    return () => {
      mountedRef.current = false;
      activeRunTokenRef.current = null;
      release();
    };
  }, [ownerId]);

  useEffect(() => {
    if (!shouldScrollResultRef.current || !result) return;
    shouldScrollResultRef.current = false;
    const prefersReduced =
      typeof window !== 'undefined' &&
      Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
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
    const subscription = ensureInitializedStorage()
      .then(({ profile: loaded }) => {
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
        setLearningPath(
          resolveActiveLearningPath({
            learningPath: loaded.learningPath,
            activeCareerTargetId: loaded.activeCareerTargetId,
          }),
        );
        setWeeklyBudget(loaded.weeklyBudgetMinutes);
        if (loaded.diagnosticResult) {
          setResult(loaded.diagnosticResult);
          setAiHabit(loaded.diagnosticResult.aiHabitSelfReport);
        }
        return subscribeLiveQueryWhenVisible(readCurriculumProgress, {
          next: (snap) => {
            if (!active) return;
            setCompletedRefIds(snap.completedRefIds);
            if (snap.profile) {
              setLearningPath(
                resolveActiveLearningPath({
                  learningPath: snap.profile.learningPath,
                  activeCareerTargetId: snap.profile.activeCareerTargetId,
                }),
              );
              setWeeklyBudget(snap.profile.weeklyBudgetMinutes);
            }
          },
        });
      })
      .catch(() => {});
    return () => {
      active = false;
      void subscription.then((sub) => sub?.unsubscribe());
    };
  }, []);

  if (!diagnosticAssessment) {
    return <div>Không tìm thấy dữ liệu bài chẩn đoán đầu vào.</div>;
  }

  const handleQuickPathChange = async (nextPath: LearningPath) => {
    setLearningPath(nextPath);
    setSetupSavedNotice('');
    try {
      await updateUserProfile({ learningPath: nextPath });
      if (mountedRef.current) {
        setSetupSavedNotice(
          `Đã lưu nhánh học "${LEARNING_PATH_META_VI[nextPath].titleVi}" vào hồ sơ cục bộ.`,
        );
      }
    } catch {
      // Non-fatal
    }
  };

  const handleQuickBudgetChange = async (nextBudget: number) => {
    const clamped = Math.min(
      MAX_WEEKLY_BUDGET_MINUTES,
      Math.max(MIN_WEEKLY_BUDGET_MINUTES, Math.round(nextBudget || 420)),
    );
    setWeeklyBudget(clamped);
    setSetupSavedNotice('');
    try {
      await updateUserProfile({ weeklyBudgetMinutes: clamped });
      if (mountedRef.current) {
        setSetupSavedNotice(`Đã cập nhật quỹ thời gian tuần: tối đa ${clamped} phút/tuần.`);
      }
    } catch {
      // Non-fatal
    }
  };

  const handleRunCodeQuestion = async (questionId: string) => {
    if (runningQuestionId !== null) return;
    const q = diagnosticAssessment.questions.find((item) => item.id === questionId);
    if (!q) return;
    const code = codeInputs[questionId] ?? q.starterCode ?? '';
    runSeqRef.current += 1;
    const runToken = `${ownerId}-${questionId}-${runSeqRef.current}`;
    activeRunTokenRef.current = runToken;
    setRunningQuestionId(questionId);
    try {
      const runResult = await getSharedPyodideClient().run({
        code,
        requiredPackages: q.requiredPackages ?? [],
        testCases: q.testCases ?? [],
        timeoutMs: 5000,
        ownerId,
        runToken,
      });
      if (!mountedRef.current || activeRunTokenRef.current !== runToken) return;
      const ok = runResult.allPassed && runResult.status === 'completed';
      const msg = ok
        ? `Đạt ${runResult.passedCount}/${runResult.totalCount} test cases.`
        : runResult.status === 'stopped'
          ? 'Đã dừng lượt chạy theo yêu cầu.'
          : runResult.status === 'timeout'
            ? 'Quá thời hạn 5.000 ms (kiểm tra vòng lặp vô hạn).'
            : runResult.stderr ||
              runResult.testResults.find((t) => !t.passed)?.error ||
              'Chưa đạt test.';
      setCodeFeedback((prev) => ({
        ...prev,
        [questionId]: {
          code,
          passed: ok,
          msg,
        },
      }));
    } finally {
      if (mountedRef.current && activeRunTokenRef.current === runToken) {
        activeRunTokenRef.current = null;
        setRunningQuestionId(null);
      }
    }
  };

  const handleStopCodeQuestion = (questionId: string) => {
    activeRunTokenRef.current = null;
    getSharedPyodideClient().stop(ownerId);
    setRunningQuestionId(null);
    const code = codeInputs[questionId] ?? '';
    setCodeFeedback((prev) => ({
      ...prev,
      [questionId]: {
        code,
        passed: false,
        msg: 'Đã dừng lượt chạy theo yêu cầu.',
      },
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving || submitLockRef.current) return;
    submitLockRef.current = true;
    setSaveError(null);
    setSaving(true);
    try {
      const verifiedCodeAnswers = Object.fromEntries(
        Object.entries(codeFeedback)
          .filter(([id, feedback]) => feedback.passed && feedback.code === codeInputs[id])
          .map(([id, feedback]) => [id, feedback.code]),
      );
      const submittedAnswers = sanitizeAssessmentAnswersForExport({
        ...answers,
        ...verifiedCodeAnswers,
      });
      const computed = scoreDiagnosticAssessment({
        questions: diagnosticAssessment.questions,
        answers: submittedAnswers,
        passedCodeQuestionIds: Object.keys(verifiedCodeAnswers),
        aiHabitSelfReport: aiHabit,
        durationMinutes: 25,
      });

      const clampedBudget = Math.min(
        MAX_WEEKLY_BUDGET_MINUTES,
        Math.max(MIN_WEEKLY_BUDGET_MINUTES, Math.round(weeklyBudget || 420)),
      );

      await db.transaction(
        'rw',
        [db.userProfile, db.assessmentResults, db.studySessions],
        async () => {
          await updateUserProfile({
            onboardingCompleted: true,
            diagnosticResult: computed,
            learningPath,
            weeklyBudgetMinutes: clampedBudget,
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
          await recordStudySessionActivity({
            activityRefId: 'assess-diag-00',
            minutesSpent: 30,
            completedAt: computed.completedAt,
          });
        },
      );
      if (!mountedRef.current) return;
      shouldScrollResultRef.current = true;
      setResult(computed);
    } catch (err) {
      if (mountedRef.current) {
        setSaveError(
          isQuotaExceededError(err)
            ? formatStorageQuotaErrorVi('lưu kết quả chẩn đoán')
            : 'Chưa lưu được kết quả chẩn đoán. Hãy nộp lại để thử lần nữa.',
        );
      }
    } finally {
      submitLockRef.current = false;
      if (mountedRef.current) {
        setSaving(false);
      }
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

  const lessonResolution = result
    ? resolveDiagnosticRecommendedLesson(result, completedRefIds)
    : null;
  const immediateLessonNode = lessonResolution
    ? getLessonNode(lessonResolution.immediateLessonId)
    : undefined;
  const phase1LessonNode = lessonResolution
    ? getLessonNode(lessonResolution.phase1EntryLessonId)
    : undefined;

  return (
    <div className="space-y-6">
      <header className="surface-card p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1.5 max-w-3xl">
          <h1 className="text-2xl font-semibold tracking-tight m-0">
            Thiết lập Lộ trình &amp; Chẩn đoán đầu vào (7 Lĩnh vực · Không Exam Bypass từ C++)
          </h1>
          <p className="text-sm m-0 leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            Chọn hướng học và quỹ thời gian tuần của bạn, sau đó làm bài chẩn đoán thực chất (tư duy
            C++, cú pháp Python, tự debug traceback, Git/.venv, Toán AI, ML &amp; Tiếng Anh kỹ
            thuật) hoặc tạm hoãn để học Bài mở đầu Phase 0 trước.
          </p>
          <div className="pt-1 text-xs font-mono tabular-nums" style={{ color: 'var(--text-muted)' }}>
            Tiến độ trả lời: <strong>{answeredCount}/{diagnosticAssessment.questions.length}</strong>{' '}
            câu · Thời lượng khuyến nghị ~25–30 phút (có thể chia 2 buổi ngắn)
          </div>
        </div>
        <div className="hidden sm:block shrink-0">
          <SalamanderIllustration pose="start" widthPx={92} decorative />
        </div>
      </header>

      {/* Quick Onboarding Setup: Path (AI vs DA) + Weekly Budget (60..420m) */}
      <section
        aria-label="Thiết lập nhanh hướng học và quỹ thời gian"
        className="surface-card p-5 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-semibold m-0">
            Bước 1 · Chọn hướng học &amp; Quỹ thời gian mỗi tuần
          </h2>
          <Link href="/dashboard" className="btn-secondary text-xs no-underline">
            <LayoutDashboard size={14} strokeWidth={1.5} aria-hidden="true" />
            <span>Tạm hoãn chẩn đoán, về Bàn học</span>
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {(['AI_ENGINEER', 'DATA_ANALYST'] as const).map((pathKey) => {
            const selected = learningPath === pathKey;
            const meta = LEARNING_PATH_META_VI[pathKey];
            return (
              <button
                key={pathKey}
                type="button"
                aria-pressed={selected}
                onClick={() => void handleQuickPathChange(pathKey)}
                className="text-left rounded-md border p-3.5 space-y-1 cursor-pointer"
                style={{
                  borderColor: selected ? 'var(--accent)' : 'var(--border-strong)',
                  backgroundColor: selected ? 'var(--accent-soft)' : 'var(--bg-surface)',
                }}
              >
                <div className="text-sm font-semibold">{meta.titleVi}</div>
                <div className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                  {meta.summaryVi}
                </div>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-end justify-between gap-3 pt-1">
          <div>
            <label htmlFor="onboarding-weekly-budget" className="block text-xs font-medium mb-1">
              Ngân sách học mỗi tuần (60–420 phút/tuần; ví dụ 150 phút ≈ 6 buổi ngắn 25 phút):
            </label>
            <div className="flex flex-wrap items-center gap-2">
              <input
                id="onboarding-weekly-budget"
                type="number"
                min={MIN_WEEKLY_BUDGET_MINUTES}
                max={MAX_WEEKLY_BUDGET_MINUTES}
                aria-label="Ngân sách học mỗi tuần tính bằng phút"
                value={weeklyBudget}
                onChange={(e) => setWeeklyBudget(Number(e.target.value))}
                onBlur={() => void handleQuickBudgetChange(weeklyBudget)}
                className="rounded-md border px-3 py-1.5 text-sm font-mono tabular-nums w-32 max-w-full"
                style={{
                  backgroundColor: 'var(--bg-code)',
                  borderColor: 'var(--border-strong)',
                  color: 'var(--text-primary)',
                }}
              />
              {[
                { m: 150, label: '150p (~25p × 6 buổi)' },
                { m: 300, label: '300p (5 giờ/tuần)' },
                { m: 420, label: '420p (7 giờ chuẩn)' },
              ].map((preset) => (
                <button
                  key={preset.m}
                  type="button"
                  aria-pressed={weeklyBudget === preset.m}
                  onClick={() => void handleQuickBudgetChange(preset.m)}
                  className={
                    weeklyBudget === preset.m ? 'btn-primary text-xs' : 'btn-secondary text-xs'
                  }
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>
          {setupSavedNotice && (
            <span role="status" className="text-xs font-medium" style={{ color: 'var(--success)' }}>
              {setupSavedNotice}
            </span>
          )}
        </div>
      </section>

      {queryDrillId && (
        <section aria-label="Bài bù được chọn từ lộ trình" className="surface-card p-5">
          <RemedialDrillClient drillId={queryDrillId} />
        </section>
      )}

      {saveError && (
        <p role="alert" className="text-sm" style={{ color: 'var(--danger)' }}>
          {saveError}
        </p>
      )}

      {result && lessonResolution && (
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
              vẫn xếp bạn bắt đầu từ <strong>Phase 1 Python Recovery</strong> (
              <code>{lessonResolution.phase1EntryLessonId}</code>) để tránh hổng nền.
            </div>
          )}

          {lessonResolution.requiresOrientationFirst && (
            <div
              className="rounded-md border p-3 text-xs leading-relaxed"
              style={{
                backgroundColor: 'var(--bg-subtle)',
                borderColor: 'var(--border-hairline)',
                color: 'var(--text-secondary)',
              }}
            >
              Điểm vào Phase 1 sau chẩn đoán:{' '}
              <strong>
                {phase1LessonNode?.titleVi ?? lessonResolution.phase1EntryLessonId}
              </strong>{' '}
              (<code>{lessonResolution.phase1EntryLessonId}</code>). Vì bạn chưa hoàn thành bài định
              hướng Phase 0, hệ thống dẫn bạn đi qua{' '}
              <strong>{immediateLessonNode?.titleVi ?? 'Bài mở đầu Phase 0'}</strong> trước để đồng
              bộ với Bàn học.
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
            <Link
              href={`/learn/${lessonResolution.immediateLessonId}`}
              className="btn-primary no-underline"
            >
              <span>
                Bắt đầu học:{' '}
                {immediateLessonNode?.titleVi ?? lessonResolution.immediateLessonId}
                {!lessonResolution.requiresOrientationFirst
                  ? ` (${lessonResolution.phase1EntryLessonId})`
                  : ''}
              </span>
              <ArrowRight size={15} strokeWidth={1.5} aria-hidden="true" />
            </Link>
            <Link href="/roadmap" className="btn-secondary no-underline">
              <Compass size={16} strokeWidth={1.5} aria-hidden="true" />
              <span>Xem lộ trình đã cá nhân hóa</span>
            </Link>
            <Link href="/dashboard" className="btn-secondary no-underline">
              <LayoutDashboard size={15} strokeWidth={1.5} aria-hidden="true" />
              <span>Về Bàn học</span>
            </Link>
          </div>
        </section>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="surface-card p-5 space-y-3">
          <h2 className="text-base font-semibold m-0">
            Bước 2 · Thói quen dùng AI khi viết code hiện tại
          </h2>
          <label htmlFor="ai-habit-select" className="block text-xs" style={{ color: 'var(--text-secondary)' }}>
            Hãy chọn trung thực mức độ phụ thuộc AI của bạn để lịch học điều chỉnh cường độ luyện tự code:
          </label>
          <select
            id="ai-habit-select"
            aria-label="Mức độ phụ thuộc AI khi viết code hiện tại"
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

        {diagnosticAssessment.questions.map((q, index) => {
          const isThisRunning = runningQuestionId === q.id;
          return (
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
                    Đáp án số cho câu {index + 1}
                  </label>
                  <input
                    id={`num-${q.id}`}
                    type="number"
                    step="any"
                    aria-label={`Đáp án số cho câu ${index + 1}`}
                    value={answers[q.id] !== undefined ? String(answers[q.id]) : ''}
                    onChange={(e) =>
                      setAnswers((prev) => ({
                        ...prev,
                        [q.id]: e.target.value === '' ? undefined : Number(e.target.value),
                      }))
                    }
                    placeholder="Nhập đáp án số..."
                    className="rounded-md border px-3 py-2 text-sm font-mono w-48 max-w-full"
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
                    spellCheck={false}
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
                      disabled={runningQuestionId !== null}
                      onClick={() => void handleRunCodeQuestion(q.id)}
                      className="btn-secondary text-xs"
                    >
                      <Play size={14} strokeWidth={1.5} aria-hidden="true" />
                      <span>
                        {isThisRunning ? 'Đang chạy…' : 'Chạy & Kiểm tra Test Case'}
                      </span>
                    </button>
                    {isThisRunning && (
                      <button
                        type="button"
                        onClick={() => handleStopCodeQuestion(q.id)}
                        className="btn-secondary text-xs"
                      >
                        <Square size={13} strokeWidth={1.5} aria-hidden="true" />
                        <span>Dừng</span>
                      </button>
                    )}
                    {(() => {
                      const fb = codeFeedback[q.id];
                      if (!fb || fb.code !== codeInputs[q.id]) return null;
                      return (
                        <span
                          role="status"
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
          );
        })}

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
