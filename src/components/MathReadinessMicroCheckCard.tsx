'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, CheckCircle2, RotateCcw, XCircle } from 'lucide-react';
import type { DiagnosticResult, LearningPath } from '@/types/domain';
import {
  evaluateMathStageReadiness,
  getPublicMathMicroChecks,
  gradeAllMathMicroChecks,
  isMathMicroCheckAnswered,
  sanitizeMathMicroCheckAnswers,
  type MathSubStageId,
} from '@/lib/diagnostic/mathReadiness';
import { resolveActiveLearningPath } from '@/lib/scheduling/planner';
import { db, ensureInitializedStorage, updateUserProfile } from '@/lib/storage/db';
import { MarkdownLesson } from '@/components/MarkdownLesson';

const STAGE_ORDER: MathSubStageId[] = ['MATH_LINALG', 'MATH_CALCULUS', 'MATH_PROB_STATS'];

export function MathReadinessMicroCheckCard({
  diagnostic,
}: {
  diagnostic: DiagnosticResult | null;
}) {
  const publicPrompts = getPublicMathMicroChecks();
  const [draftAnswers, setDraftAnswers] = useState<Record<string, number | string>>({});
  const [savedAnswers, setSavedAnswers] = useState<Record<string, number | string>>({});
  const [activePath, setActivePath] = useState<LearningPath>('AI_ENGINEER');
  const [submitted, setSubmitted] = useState(false);
  const [skippedMsg, setSkippedMsg] = useState('');
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    let active = true;
    void ensureInitializedStorage()
      .then(({ profile }) => {
        if (!active) return;
        setActivePath(
          resolveActiveLearningPath({
            learningPath: profile.learningPath,
            activeCareerTargetId: profile.activeCareerTargetId,
          }),
        );
        const sanitized = sanitizeMathMicroCheckAnswers(profile.mathMicroCheckAnswers);
        if (Object.keys(sanitized).length > 0) {
          setSavedAnswers(sanitized);
          setDraftAnswers(sanitized);
          setSubmitted(true);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const cleanedDraft = sanitizeMathMicroCheckAnswers(draftAnswers);
  const answeredCount = Object.keys(cleanedDraft).length;

  const handleSubmitMathCheck = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setErrorMsg('');
    setSkippedMsg('');
    setSaving(true);
    try {
      if (Object.keys(cleanedDraft).length > 0) {
        await updateUserProfile({ mathMicroCheckAnswers: cleanedDraft });
      } else {
        await db.transaction('rw', db.userProfile, async () => {
          await db.userProfile.where('id').equals('learner-primary').modify((row) => {
            delete row.mathMicroCheckAnswers;
            row.updatedAt = new Date().toISOString();
          });
        });
      }
      setSavedAnswers(cleanedDraft);
      setSubmitted(true);
    } catch {
      setErrorMsg('Chưa lưu được kết quả kiểm tra vi mô Toán. Hãy thử lại.');
    } finally {
      setSaving(false);
    }
  };

  const handleSkipMathCheck = async () => {
    setErrorMsg('');
    setSubmitted(false);
    setDraftAnswers({});
    setSavedAnswers({});
    try {
      await db.transaction('rw', db.userProfile, async () => {
        await db.userProfile.where('id').equals('learner-primary').modify((row) => {
          delete row.mathMicroCheckAnswers;
          row.updatedAt = new Date().toISOString();
        });
      });
    } catch {
      // Non-fatal
    }
    setSkippedMsg(
      'Đã bỏ qua bước kiểm tra nhanh Toán 3 chặng — lịch học giữ nguyên mặc định và không coi câu chưa làm là sai. Bạn có thể làm lại bất cứ lúc nào.',
    );
  };

  const handleStartRetake = () => {
    setSubmitted(false);
    setSkippedMsg('');
    setErrorMsg('');
    setDraftAnswers({});
  };

  const evaluation = submitted
    ? evaluateMathStageReadiness({
        diagnostic,
        microCheckAnswers: savedAnswers,
        learningPath: activePath,
      })
    : null;

  const gradedByQuestion = submitted ? gradeAllMathMicroChecks(savedAnswers) : null;

  return (
    <section
      id="math-micro-check"
      aria-label="Kiểm tra nhanh Toán 3 chặng (Tự chọn)"
      className="surface-card p-5 space-y-4"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1 max-w-3xl">
          <div className="text-xs font-mono" style={{ color: 'var(--accent)' }}>
            Bước tự chọn · Có thể bỏ qua hoặc làm lại · Không lộ đáp án trước khi nộp
          </div>
          <h2 className="text-lg font-semibold m-0">
            Kiểm tra Vi mô Toán Ứng dụng theo 3 Chặng (6 câu ngắn)
          </h2>
          <p className="text-xs m-0 leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            Xác định chính xác chặng Toán nào bạn đã vững và chặng nào cần chèn bài bù 30 phút vào lịch học. Câu để trống <strong>không bị tính là sai</strong> và không tự động đánh dấu hoàn thành bài học Toán.
            {activePath === 'DATA_ANALYST' && (
              <>
                {' '}
                (Bạn đang chọn lộ trình <strong>Chuyên viên Phân tích Dữ liệu</strong>: lịch học chỉ xét bài bù cho chặng <strong>Xác suất &amp; Thống kê</strong> khi cần.)
              </>
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {submitted && (
            <button type="button" onClick={handleStartRetake} className="btn-secondary text-xs">
              <RotateCcw size={13} strokeWidth={1.5} aria-hidden="true" />
              <span>Làm lại kiểm tra Toán</span>
            </button>
          )}
          <button type="button" onClick={() => void handleSkipMathCheck()} className="btn-secondary text-xs">
            Bỏ qua bước kiểm tra Toán
          </button>
        </div>
      </div>

      {skippedMsg && (
        <div
          role="status"
          className="rounded-md border p-3 text-xs"
          style={{
            backgroundColor: 'var(--bg-subtle)',
            borderColor: 'var(--border-strong)',
            color: 'var(--text-secondary)',
          }}
        >
          {skippedMsg}
        </div>
      )}

      {errorMsg && (
        <div
          role="alert"
          className="rounded-md border p-3 text-xs"
          style={{
            backgroundColor: 'var(--danger-soft)',
            borderColor: 'var(--danger)',
            color: 'var(--text-primary)',
          }}
        >
          {errorMsg}
        </div>
      )}

      {submitted && evaluation && gradedByQuestion && (
        <div
          role="status"
          className="rounded-md border p-4 space-y-3 text-xs"
          style={{
            backgroundColor: 'var(--bg-subtle)',
            borderColor: 'var(--border-strong)',
          }}
        >
          <div className="font-semibold text-sm" style={{ color: 'var(--text-primary)' }}>
            Kết quả độ sẵn sàng Toán 3 chặng (đã lưu vào hồ sơ cục bộ)
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
            {STAGE_ORDER.map((stage) => {
              const stageItems = publicPrompts.filter((item) => item.stage === stage);
              const firstItem = stageItems[0];
              const stageAnswered = evaluation.stageAnsweredCounts[stage];
              const stageEarned = stageItems.filter(
                (item) => gradedByQuestion[item.id]?.correct === true,
              ).length;
              const passed = evaluation.stagePassed[stage];
              const skippedStage = stageAnswered === 0;
              const appliesToSchedule =
                activePath !== 'DATA_ANALYST' || stage === 'MATH_PROB_STATS';

              return (
                <div
                  key={stage}
                  className="rounded border p-3 space-y-1"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    borderColor: skippedStage
                      ? 'var(--border-hairline)'
                      : passed
                        ? 'var(--success)'
                        : 'var(--warning)',
                  }}
                >
                  <div className="font-semibold" style={{ color: 'var(--text-primary)' }}>
                    {firstItem?.stageTitleVi ?? stage}
                  </div>
                  <div className="font-mono tabular-nums" style={{ color: 'var(--text-secondary)' }}>
                    {skippedStage
                      ? 'Chưa trả lời (giữ lịch chuẩn)'
                      : `Đúng ${stageEarned}/${stageAnswered} câu đã làm (tổng ${stageItems.length} câu)`}
                  </div>
                  <div style={{ color: 'var(--text-muted)' }}>
                    {!appliesToSchedule
                      ? 'Không bắt buộc trong lịch Data Analyst'
                      : skippedStage
                        ? 'Không chèn bài bù khi chưa làm'
                        : passed
                          ? 'Đạt yêu cầu nền tảng — không cần bài bù'
                          : 'Đã xếp bài bù 30 phút vào lịch học'}
                  </div>
                </div>
              );
            })}
          </div>

          {evaluation.requiredRemedials.length > 0 && (
            <div className="space-y-2 pt-1">
              <div className="font-semibold" style={{ color: 'var(--text-primary)' }}>
                Bài bù Toán 30 phút được đề xuất cho lộ trình của bạn:
              </div>
              <div className="flex flex-wrap gap-2">
                {evaluation.requiredRemedials.map((rem) => (
                  <Link
                    key={rem.activity.refId}
                    href={`/practice/${rem.activity.refId}`}
                    className="btn-primary text-xs no-underline"
                  >
                    <span>Mở {rem.activity.titleVi}</span>
                    <ArrowRight size={13} strokeWidth={1.5} aria-hidden="true" />
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      <form onSubmit={handleSubmitMathCheck} className="space-y-4">
        {STAGE_ORDER.map((stage) => {
          const items = publicPrompts.filter((q) => q.stage === stage);
          const stageHead = items[0];
          return (
            <div
              key={stage}
              className="rounded-md border p-4 space-y-3"
              style={{ borderColor: 'var(--border-hairline)' }}
            >
              <div>
                <h3 className="text-sm font-semibold m-0">{stageHead?.stageTitleVi ?? stage}</h3>
                <p className="text-xs m-0 mt-0.5" style={{ color: 'var(--text-muted)' }}>
                  {stageHead?.stageSubtitleVi ?? ''}
                </p>
              </div>

              <div className="space-y-3">
                {items.map((item) => {
                  const questionIndex = publicPrompts.findIndex((p) => p.id === item.id);
                  const rawVal = draftAnswers[item.id];
                  const feedback = gradedByQuestion?.[item.id];

                  return (
                    <fieldset
                      key={item.id}
                      className="surface-subtle p-3.5 space-y-2.5 border"
                      style={{ borderColor: 'var(--border-hairline)' }}
                    >
                      <legend className="text-xs font-mono px-1" style={{ color: 'var(--text-muted)' }}>
                        Câu Toán {questionIndex + 1}/{publicPrompts.length} ·{' '}
                        {item.type === 'NUMERIC' ? 'Điền đáp án số' : 'Chọn 1 đáp án'}
                      </legend>

                      <MarkdownLesson content={item.promptVi} />

                      {item.type === 'SINGLE_CHOICE' && item.optionsVi && (
                        <div className="space-y-1.5">
                          {item.optionsVi.map((opt, optIdx) => (
                            <label
                              key={optIdx}
                              className="flex items-start gap-2.5 rounded-md border p-2.5 text-sm cursor-pointer"
                              style={{
                                borderColor:
                                  rawVal === optIdx ? 'var(--accent)' : 'var(--border-hairline)',
                                backgroundColor:
                                  rawVal === optIdx ? 'var(--accent-soft)' : 'var(--bg-surface)',
                              }}
                            >
                              <input
                                type="radio"
                                name={`math-mc-${item.id}`}
                                checked={rawVal === optIdx}
                                onChange={() => {
                                  setDraftAnswers((prev) => ({ ...prev, [item.id]: optIdx }));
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
                          <label htmlFor={`math-num-${item.id}`} className="sr-only">
                            Đáp án số cho câu Toán {questionIndex + 1}
                          </label>
                          <input
                            id={`math-num-${item.id}`}
                            type="text"
                            inputMode="decimal"
                            aria-label={`Đáp án số cho câu Toán ${questionIndex + 1}`}
                            value={isMathMicroCheckAnswered(rawVal) ? String(rawVal) : ''}
                            onChange={(e) => {
                              const nextText = e.target.value;
                              setDraftAnswers((prev) => {
                                const copy = { ...prev };
                                if (nextText.trim() === '') {
                                  delete copy[item.id];
                                } else {
                                  copy[item.id] = nextText;
                                }
                                return copy;
                              });
                              if (submitted) setSubmitted(false);
                            }}
                            placeholder="Nhập đáp án số (vd: 0.75 · có thể bỏ trống)..."
                            className="rounded-md border px-3 py-2 text-sm font-mono w-64 max-w-full"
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
                          className="rounded-md border p-2.5 text-xs space-y-1"
                          style={{
                            borderColor: !feedback.answered
                              ? 'var(--border-hairline)'
                              : feedback.correct
                                ? 'var(--success)'
                                : 'var(--danger)',
                            backgroundColor: !feedback.answered
                              ? 'var(--bg-surface)'
                              : feedback.correct
                                ? 'var(--success-soft)'
                                : 'var(--danger-soft)',
                          }}
                        >
                          {!feedback.answered ? (
                            <span style={{ color: 'var(--text-muted)' }}>
                              Chưa trả lời — không tính là sai (đáp án chưa mở để bạn có thể tự làm lại sau).
                            </span>
                          ) : (
                            <>
                              <div className="font-semibold flex items-center gap-1.5">
                                {feedback.correct ? (
                                  <CheckCircle2 size={14} strokeWidth={1.75} aria-hidden="true" />
                                ) : (
                                  <XCircle size={14} strokeWidth={1.75} aria-hidden="true" />
                                )}
                                <span>{feedback.correct ? 'Chính xác!' : 'Chưa đúng.'}</span>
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
              </div>
            </div>
          );
        })}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <span className="text-xs font-mono tabular-nums" style={{ color: 'var(--text-muted)' }}>
            Đã chọn {answeredCount}/{publicPrompts.length} câu vi mô Toán
          </span>
          <button type="submit" disabled={saving} className="btn-primary text-xs">
            {saving ? 'Đang lưu...' : 'Chấm điểm Kiểm tra Toán & Cập nhật lịch'}
          </button>
        </div>
      </form>
    </section>
  );
}
