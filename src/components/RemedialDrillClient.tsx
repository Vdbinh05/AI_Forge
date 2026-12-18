'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  Compass,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import type { Exercise, UserProfile } from '@/types/domain';
import { getLessonNode } from '@/lib/content/curriculum';
import {
  evaluateMathStageReadiness,
  getMathRemedialDrillByRefId,
  gradeMathMicroCheckAnswer,
  isMathMicroCheckAnswered,
  sanitizeMathMicroCheckAnswers,
  type MathSubStageId,
} from '@/lib/diagnostic/mathReadiness';
import { resolveActiveLearningPath } from '@/lib/scheduling/planner';
import { createDefaultUserProfile, db, ensureInitializedStorage } from '@/lib/storage/db';
import { CodePlaygroundPanel } from '@/components/CodePlaygroundPanel';
import { ExerciseCard } from '@/components/ExerciseCard';
import { CopyablePre } from '@/components/ForgeMotifs';
import { MarkdownLesson } from '@/components/MarkdownLesson';
import {
  DIAGNOSTIC_REINFORCEMENT_DRILLS,
  findMathRemedialByDrillId,
} from '@/components/remedialDrillData';

const STAGE_LABELS_VI: Record<MathSubStageId, string> = {
  MATH_LINALG: 'Chặng 1 · Đại số tuyến tính (Khớp chiều Ma trận, Chuẩn L2 & Độ tương đồng Cosine)',
  MATH_CALCULUS: 'Chặng 2 · Giải tích & Tối ưu (Đạo hàm riêng, Chain Rule & Kiểm chứng Gradient số)',
  MATH_PROB_STATS:
    'Chặng 3 · Xác suất, Thống kê & Thực nghiệm (Precision/Recall lệch lớp & Sai lầm Peeking A/B)',
};

const MATH_WORKED_DETAILS: Record<
  MathSubStageId,
  {
    stepsMarkdownVi: string;
    pythonSnippet: string;
  }
> = {
  MATH_LINALG: {
    stepsMarkdownVi: [
      '1. **Quy tắc khớp chiều nhân ma trận**: Với $X \\in \\mathbb{R}^{M \\times K}$ và $W \\in \\mathbb{R}^{K \\times N}$, hai chiều kề nhau ở giữa bắt buộc bằng nhau ($K = K$), kết quả có shape $(M, N)$. Khi cộng vector bias $b$ có shape $(N,)$, NumPy tự mở rộng (broadcast) $b$ dọc theo từng hàng của batch $M$.',
      '2. **Chuẩn Euclid ($L_2$ norm) & Cosine Similarity**: $\\|a\\|_2 = \\sqrt{\\sum_i a_i^2}$. Độ tương đồng Cosine $\\cos(a, b) = \\frac{a \\cdot b}{\\|a\\|_2 \\|b\\|_2 + \\epsilon}$ chỉ đo **góc hướng** giữa hai vector trong $[-1, 1]$: nếu $b = 2a$ (cùng hướng dương), $\\cos(a, b) = 1.0$.',
    ].join('\n'),
    pythonSnippet: `import numpy as np

X = np.array([[1.0, 2.0, 0.0], [3.0, 4.0, 0.0]])  # shape (2, 3)
W = np.array([[0.5, -1.0], [1.0, 0.5], [2.0, 1.0]])  # shape (3, 2)
b = np.array([0.1, -0.2])  # shape (2,)
logits = X @ W + b
print("Shape X @ W + b:", logits.shape)

a = np.array([3.0, 4.0])
c = np.array([6.0, 8.0])
cos_sim = float(np.dot(a, c) / (np.linalg.norm(a) * np.linalg.norm(c)))
print(f"Cosine([3,4], [6,8]) = {cos_sim:.4f}")`,
  },
  MATH_CALCULUS: {
    stepsMarkdownVi: [
      '1. **Đạo hàm hợp (Chain Rule) một biến**: Đặt $u(w) = 2w - 6$ và $L(u) = u^2$. Khi đó $\\frac{dL}{dw} = \\frac{dL}{du} \\cdot \\frac{du}{dw} = 2u \\cdot 2 = 4(2w - 6)$. Tại $w = 4$: $\\frac{dL}{dw} = 4(8 - 6) = 8 > 0$, nên bước cập nhật Gradient Descent $w_{\\text{new}} = w - \\eta \\cdot 8$ dịch chuyển $w$ giảm về điểm cực tiểu $w^* = 3$.',
      '2. **Kiểm tra Gradient bằng sai phân hữu hạn hai phía**: Dùng $\\frac{L(w + \\epsilon) - L(w - \\epsilon)}{2\\epsilon}$ với $\\epsilon = 10^{-5}$ giúp triệt tiêu số hạng bậc hai trong khai triển Taylor, đạt sai số $O(\\epsilon^2)$ chính xác hơn hẳn sai phân một phía $O(\\epsilon)$.',
    ].join('\n'),
    pythonSnippet: `def loss_fn(w: float) -> float:
    return (2.0 * w - 6.0) ** 2

w0 = 4.0
 eps = 1e-5
analytic_grad = 4.0 * (2.0 * w0 - 6.0)
central_diff = (loss_fn(w0 + eps) - loss_fn(w0 - eps)) / (2.0 * eps)
forward_diff = (loss_fn(w0 + eps) - loss_fn(w0)) / eps
print(f"Analytic grad : {analytic_grad:.8f}")
print(f"Central diff  : {central_diff:.8f} (err={abs(central_diff - analytic_grad):.2e})")
print(f"Forward diff  : {forward_diff:.8f} (err={abs(forward_diff - analytic_grad):.2e})")`.replace('\n eps =', '\neps ='),
  },
  MATH_PROB_STATS: {
    stepsMarkdownVi: [
      '1. **Precision, Recall & Bẫy Accuracy trên dữ liệu lệch lớp**: Khi lớp dương (gian lận / lỗi sản phẩm / khách rời bỏ) chỉ chiếm $2\\%$, mô hình đoán toàn bộ là âm vẫn đạt Accuracy $98\\%$ nhưng Recall $= 0$. Hãy tách bảng nhầm lẫn: $\\text{Precision} = \\frac{TP}{TP + FP}$ (độ chuẩn xác trong các ca cảnh báo) và $\\text{Recall} = \\frac{TP}{TP + FN}$ (tỷ lệ bắt trúng trên tổng số ca dương thật).',
      '2. **Cỡ mẫu cố định & Bẫy nhìn trộm (Peeking) trong A/B Testing**: Giá trị $p\\text{-value} < 0.05$ chỉ bảo toàn mức ý nghĩa $\\alpha = 5\\%$ khi kiểm định tại đúng cỡ mẫu đã thiết kế trước (hoặc dùng kiểm định tuần tự có hiệu chỉnh biên). Nhìn trộm $p\\text{-value}$ mỗi ngày để dừng sớm làm tỷ lệ dương tính giả (False Positive) tăng vọt.',
    ].join('\n'),
    pythonSnippet: `tp, fp, fn, tn = 15, 10, 5, 970
total = tp + fp + fn + tn
accuracy = (tp + tn) / total
precision = tp / (tp + fp)
recall = tp / (tp + fn)
f1 = 2 * precision * recall / (precision + recall)
print(f"Accuracy={accuracy:.3f} | Precision={precision:.3f} | Recall={recall:.3f} | F1={f1:.3f}")`,
  },
};

export function RemedialDrillClient({
  drillId,
  anchoredExercises = [],
}: {
  drillId: string;
  anchoredExercises?: Exercise[];
}) {
  const baseId = drillId.split('__part')[0] ?? drillId;
  const reinforcementSpec = DIAGNOSTIC_REINFORCEMENT_DRILLS[baseId] ?? null;

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [answers, setAnswers] = useState<Record<string, number | string>>({});
  const [submitted, setSubmitted] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');

  useEffect(() => {
    let active = true;
    void ensureInitializedStorage()
      .then(({ profile: loaded }) => {
        if (!active) return;
        setProfile(loaded);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const activePath = resolveActiveLearningPath({
    learningPath: profile?.learningPath,
    activeCareerTargetId: profile?.activeCareerTargetId,
  });
  const mathDrillView = getMathRemedialDrillByRefId(baseId, { learningPath: activePath });
  const mathSpec = findMathRemedialByDrillId(baseId);

  if (!mathDrillView && !reinforcementSpec) {
    return null;
  }

  if (reinforcementSpec) {
    const anchoredLesson = getLessonNode(reinforcementSpec.anchoredLessonId);
    const coreAnchoredExercises = anchoredExercises.filter((ex) => !ex.variantOfExerciseId);
    const coreIds = coreAnchoredExercises.map((ex) => ex.id);

    return (
      <div className="space-y-5">
        <nav className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <Link
            href="/roadmap"
            className="inline-flex items-center gap-1 font-medium no-underline hover:underline"
            style={{ color: 'var(--accent)' }}
          >
            <ArrowLeft size={13} strokeWidth={1.5} aria-hidden="true" />
            <span>Quay về Lộ trình học thích ứng</span>
          </Link>
          <Link
            href={`/learn/${reinforcementSpec.anchoredLessonId}`}
            className="inline-flex items-center gap-1 font-medium no-underline hover:underline"
            style={{ color: 'var(--accent)' }}
          >
            <BookOpen size={13} strokeWidth={1.5} aria-hidden="true" />
            <span>
              Mở bài học gốc: {anchoredLesson?.titleVi ?? reinforcementSpec.anchoredLessonId} →
            </span>
          </Link>
        </nav>

        <header className="surface-card p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
            <span style={{ color: 'var(--accent)' }}>{reinforcementSpec.domainLabelVi}</span>
            <span className="inline-flex items-center gap-1 tabular-nums" style={{ color: 'var(--text-muted)' }}>
              <Clock size={13} strokeWidth={1.5} aria-hidden="true" />~{reinforcementSpec.minutes} phút
            </span>
          </div>
          <h1 className="text-xl font-semibold m-0">{reinforcementSpec.titleVi}</h1>
          <p className="text-sm m-0 leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            <MarkdownLesson inline content={reinforcementSpec.summaryVi} />
          </p>
          <div className="surface-subtle p-3.5 space-y-1.5 text-xs">
            <div className="font-semibold" style={{ color: 'var(--text-primary)' }}>
              Trọng tâm rèn luyện trước khi đi tiếp:
            </div>
            <ul className="m-0 pl-5 space-y-1" style={{ color: 'var(--text-secondary)' }}>
              {reinforcementSpec.checklistVi.map((item, idx) => (
                <li key={idx}>
                  <MarkdownLesson inline content={item} />
                </li>
              ))}
            </ul>
          </div>
          <div className="flex flex-wrap gap-2.5 pt-1">
            <Link
              href={`/learn/${reinforcementSpec.anchoredLessonId}`}
              className="btn-primary text-xs no-underline"
            >
              <BookOpen size={14} strokeWidth={1.5} aria-hidden="true" />
              <span>Đọc lại lý thuyết &amp; ví dụ ({reinforcementSpec.anchoredLessonId})</span>
            </Link>
            {reinforcementSpec.refId === 'drill-eng-glossary' && (
              <Link href="/english" className="btn-secondary text-xs no-underline">
                <span>Mở Sổ tay Tiếng Anh &amp; Thuật ngữ (/english)</span>
              </Link>
            )}
            <Link href="/roadmap" className="btn-secondary text-xs no-underline">
              <Compass size={14} strokeWidth={1.5} aria-hidden="true" />
              <span>Về Lộ trình</span>
            </Link>
          </div>
        </header>

        {coreAnchoredExercises.length > 0 && (
          <section className="space-y-4" aria-label="Bài tập thực hành gắn với bài bù">
            <h2 className="text-base font-semibold m-0">
              Thực hành củng cố trực tiếp ({coreAnchoredExercises.length} bài từ{' '}
              {reinforcementSpec.anchoredLessonId})
            </h2>
            {coreAnchoredExercises.map((ex) => (
              <ExerciseCard key={ex.id} exercise={ex} lessonExerciseIds={coreIds} />
            ))}
          </section>
        )}
      </div>
    );
  }

  // Math Stage Remedial Drill (drill-math-linalg, drill-math-calculus-grad, drill-math-prob-stats-metrics)
  const drillView = mathDrillView!;
  const spec = mathSpec!;
  const orderedQuestions = [
    drillView.recheckQuestion,
    ...drillView.stageQuestions.filter((q) => q.id !== drillView.recheckQuestion.id),
  ];
  const details = MATH_WORKED_DETAILS[drillView.stage];

  const primaryAnchorId = drillView.anchorLessonId;
  const nextAnchorId =
    activePath === 'DATA_ANALYST' && spec.daFallbackBeforeRefId
      ? spec.daFallbackBeforeRefId
      : spec.fallbackBeforeRefId;
  const primaryAnchorLesson = getLessonNode(primaryAnchorId);
  const nextAnchorLesson = getLessonNode(nextAnchorId);

  const sanitizedStageAnswers = sanitizeMathMicroCheckAnswers(answers);

  const handleCheckSelfTest = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    setStatusMsg('');

    if (Object.keys(sanitizedStageAnswers).length === 0) {
      setStatusMsg('Bạn chưa điền đáp án nào — hệ thống không tính câu bỏ trống là sai.');
      return;
    }

    try {
      await db.transaction('rw', db.userProfile, async () => {
        const current = (await db.userProfile.get('learner-primary')) ?? createDefaultUserProfile();
        const existingMath = sanitizeMathMicroCheckAnswers(current.mathMicroCheckAnswers);
        const mergedMath = { ...existingMath, ...sanitizedStageAnswers };
        await db.userProfile.put({
          ...current,
          mathMicroCheckAnswers: mergedMath,
          updatedAt: new Date().toISOString(),
        });
      });

      const evalAfter = evaluateMathStageReadiness({
        diagnostic: profile?.diagnosticResult ?? null,
        microCheckAnswers: sanitizedStageAnswers,
        learningPath: activePath,
      });
      if (
        evalAfter.stagePassed[drillView.stage] &&
        Object.keys(sanitizedStageAnswers).length === orderedQuestions.length
      ) {
        setStatusMsg(
          'Đã vượt qua cả 2 câu tự kiểm của chặng Toán này! Lịch học thích ứng đã cập nhật tiến độ kiểm tra vi mô của bạn.',
        );
      } else {
        setStatusMsg('Đã chấm câu tự kiểm và lưu kết quả. Xem giải thích từng bước bên dưới để rà lại công thức.');
      }
    } catch {
      setStatusMsg('Đã chấm câu tự kiểm tại chỗ.');
    }
  };

  const handleRetake = () => {
    setAnswers({});
    setSubmitted(false);
    setStatusMsg('');
  };

  return (
    <div className="space-y-5 max-w-4xl">
      <nav
        aria-label="Điều hướng bài bù Toán"
        className="flex flex-wrap items-center justify-between gap-2 text-xs"
      >
        <Link
          href="/roadmap"
          className="inline-flex items-center gap-1 font-medium no-underline hover:underline"
          style={{ color: 'var(--accent)' }}
        >
          <ArrowLeft size={13} strokeWidth={1.5} aria-hidden="true" />
          <span>Quay về Lộ trình học thích ứng</span>
        </Link>
        <Link
          href="/onboarding#math-micro-check"
          className="inline-flex items-center gap-1 font-medium no-underline hover:underline"
          style={{ color: 'var(--accent)' }}
        >
          <Compass size={13} strokeWidth={1.5} aria-hidden="true" />
          <span>Bộ 6 câu Kiểm tra Toán 3 chặng →</span>
        </Link>
      </nav>

      <header className="surface-card p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
          <span style={{ color: 'var(--accent)' }}>{STAGE_LABELS_VI[spec.stage]}</span>
          <span className="inline-flex items-center gap-1 tabular-nums" style={{ color: 'var(--text-muted)' }}>
            <Clock size={13} strokeWidth={1.5} aria-hidden="true" />~{spec.activity.minutes} phút · Mã:{' '}
            {spec.activity.refId}
          </span>
        </div>
        <h1 className="text-xl font-semibold m-0">{spec.activity.titleVi}</h1>
        <p className="text-sm m-0 leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
          Bài ôn bổ trợ ngắn giúp lấp đúng lỗ hổng công thức trước khi bước vào bài học tiếp theo (
          <code>{nextAnchorId}</code>), không tự động đánh dấu hoàn thành thay bài học chính thức.
        </p>
      </header>

      <section className="surface-card p-5 space-y-4" aria-label="Tóm tắt lý thuyết và ví dụ minh họa">
        <h2 className="text-base font-semibold m-0">1. Tóm tắt trọng tâm &amp; Ví dụ tính tay</h2>
        <div className="surface-subtle p-4 text-sm space-y-2">
          <div className="text-xs font-semibold" style={{ color: 'var(--accent)' }}>
            Tóm tắt thực hành nhanh:
          </div>
          <MarkdownLesson content={spec.workedSummaryVi} />
        </div>

        <div className="prose-lesson">
          <MarkdownLesson content={details.stepsMarkdownVi} />
        </div>

        <div className="space-y-2">
          <div className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
            Mã kiểm chứng nhanh bằng Python (có thể sao chép hoặc bấm Chạy code bên dưới):
          </div>
          <CopyablePre
            rawText={details.pythonSnippet}
            className="rounded border p-3 text-xs font-mono overflow-x-auto m-0"
            style={{ backgroundColor: 'var(--bg-code)', borderColor: 'var(--border-hairline)' }}
          >
            <code>{details.pythonSnippet}</code>
          </CopyablePre>
        </div>

        <CodePlaygroundPanel
          key={`remedial-py-${spec.activity.refId}`}
          titleVi={`Thử nghiệm số học: ${spec.activity.refId}`}
          initialCode={details.pythonSnippet}
          executionRuntime="PYODIDE_BROWSER"
          requiredPackages={spec.stage === 'MATH_LINALG' ? ['numpy'] : []}
        />
      </section>

      <form
        onSubmit={handleCheckSelfTest}
        className="surface-card p-5 space-y-4"
        aria-label="Câu hỏi tự kiểm tra sau bài bù"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold m-0">
              2. Câu tự kiểm tra ({orderedQuestions.length} câu · không lộ đáp án trước khi nộp)
            </h2>
            <p className="text-xs m-0 mt-0.5" style={{ color: 'var(--text-muted)' }}>
              Tự tính tay hoặc kiểm nghiệm trên khung Python rồi điền đáp án để xác nhận đã nắm chắc chặng này.
            </p>
          </div>
          {submitted && (
            <button type="button" onClick={handleRetake} className="btn-secondary text-xs">
              <RotateCcw size={13} strokeWidth={1.5} aria-hidden="true" />
              <span>Làm lại câu tự kiểm</span>
            </button>
          )}
        </div>

        {statusMsg && (
          <div
            role="status"
            className="rounded-md border p-3 text-xs"
            style={{
              backgroundColor: 'var(--bg-subtle)',
              borderColor: 'var(--border-strong)',
              color: 'var(--text-primary)',
            }}
          >
            {statusMsg}
          </div>
        )}

        {orderedQuestions.map((item, idx) => {
          const currentVal = answers[item.id];
          const feedback = submitted ? gradeMathMicroCheckAnswer(item.id, currentVal) : null;
          const isPrimaryRecheck = item.id === drillView.recheckQuestion.id;

          return (
            <fieldset
              key={item.id}
              className="rounded-md border p-4 space-y-3"
              style={{ borderColor: 'var(--border-hairline)' }}
            >
              <legend className="text-xs font-mono px-1" style={{ color: 'var(--text-muted)' }}>
                Câu tự kiểm {idx + 1}/{orderedQuestions.length}
                {isPrimaryRecheck ? ' · Trọng tâm bài bù' : ''} ({item.id})
              </legend>

              <MarkdownLesson content={item.promptVi} />

              {item.type === 'SINGLE_CHOICE' && item.optionsVi && (
                <div className="space-y-2">
                  {item.optionsVi.map((opt, optIdx) => (
                    <label
                      key={optIdx}
                      className="flex items-start gap-2.5 rounded-md border p-2.5 text-sm cursor-pointer"
                      style={{
                        borderColor:
                          currentVal === optIdx ? 'var(--accent)' : 'var(--border-hairline)',
                        backgroundColor:
                          currentVal === optIdx ? 'var(--accent-soft)' : 'var(--bg-surface)',
                      }}
                    >
                      <input
                        type="radio"
                        name={`recheck-${item.id}`}
                        checked={currentVal === optIdx}
                        onChange={() => {
                          setAnswers((prev) => ({ ...prev, [item.id]: optIdx }));
                          if (submitted) setSubmitted(false);
                        }}
                        className="mt-1"
                      />
                      <MarkdownLesson inline content={opt} />
                    </label>
                  ))}
                </div>
              )}

              {item.type === 'NUMERIC' && (
                <div>
                  <label htmlFor={`recheck-num-${item.id}`} className="sr-only">
                    Đáp án số cho {item.id}
                  </label>
                  <input
                    id={`recheck-num-${item.id}`}
                    type="text"
                    inputMode="decimal"
                    value={isMathMicroCheckAnswered(currentVal) ? String(currentVal) : ''}
                    onChange={(e) => {
                      const raw = e.target.value;
                      setAnswers((prev) => {
                        const copy = { ...prev };
                        if (raw.trim() === '') {
                          delete copy[item.id];
                        } else {
                          copy[item.id] = raw;
                        }
                        return copy;
                      });
                      if (submitted) setSubmitted(false);
                    }}
                    placeholder="Nhập đáp án số..."
                    className="rounded-md border px-3 py-2 text-sm font-mono w-56 max-w-full"
                    style={{
                      backgroundColor: 'var(--bg-code)',
                      borderColor: 'var(--border-strong)',
                      color: 'var(--text-primary)',
                    }}
                  />
                </div>
              )}

              {submitted && feedback && (
                <div
                  className="rounded-md border p-3 text-xs space-y-1"
                  style={{
                    borderColor: !feedback.answered
                      ? 'var(--border-strong)'
                      : feedback.correct
                        ? 'var(--success)'
                        : 'var(--danger)',
                    backgroundColor: !feedback.answered
                      ? 'var(--bg-subtle)'
                      : feedback.correct
                        ? 'var(--success-soft)'
                        : 'var(--danger-soft)',
                  }}
                >
                  {!feedback.answered ? (
                    <span style={{ color: 'var(--text-secondary)' }}>
                      Chưa trả lời — không tính là sai (đáp án được giữ kín để bạn tự thử sau).
                    </span>
                  ) : (
                    <>
                      <div className="font-semibold flex items-center gap-1.5">
                        {feedback.correct ? (
                          <CheckCircle2 size={15} strokeWidth={1.75} aria-hidden="true" />
                        ) : (
                          <XCircle size={15} strokeWidth={1.75} aria-hidden="true" />
                        )}
                        <span>{feedback.correct ? 'Chính xác!' : 'Chưa khớp — xem giải thích để đối chiếu:'}</span>
                      </div>
                      {feedback.explanationVi && (
                        <div>
                          <MarkdownLesson inline content={feedback.explanationVi} />
                        </div>
                      )}
                    </>
                  )}
                </div>
              )}
            </fieldset>
          );
        })}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <button type="submit" className="btn-primary text-xs">
            Kiểm tra câu tự kiểm &amp; Lưu kết quả
          </button>
          <div className="flex flex-wrap gap-2">
            <Link href={`/learn/${primaryAnchorId}`} className="btn-secondary text-xs no-underline">
              <BookOpen size={14} strokeWidth={1.5} aria-hidden="true" />
              <span>Ôn bài {primaryAnchorLesson?.id ?? primaryAnchorId}</span>
            </Link>
            <Link href={`/learn/${nextAnchorId}`} className="btn-secondary text-xs no-underline">
              <span>Tiếp tục {nextAnchorLesson?.id ?? nextAnchorId}</span>
              <ArrowRight size={14} strokeWidth={1.5} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </form>
    </div>
  );
}
