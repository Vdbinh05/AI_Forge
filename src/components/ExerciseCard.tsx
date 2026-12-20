'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, XCircle } from 'lucide-react';
import type { CodingAttempt, Exercise } from '@/types/domain';
import {
  db,
  ensureInitializedStorage,
  recordExerciseChoiceWrongAttempt,
  recordExerciseHintReveal,
  recordStudySessionActivity,
} from '@/lib/storage/db';
import { curriculumProgressTables, readCurriculumProgress } from '@/lib/storage/curriculumProgress';
import { applyCodingAttemptToProgress } from '@/lib/assessments/mastery';
import { getExercisesForLesson } from '@/lib/content/curriculum';
import {
  getLessonCoreRequiredExerciseIds,
  getLessonMasteryGateId,
  getLessonVariantsMap,
} from '@/lib/curriculum/prerequisites';
import { CodePlaygroundPanel } from '@/components/CodePlaygroundPanel';
import { MarkdownLesson } from '@/components/MarkdownLesson';

export interface ExerciseCardProps {
  exercise: Exercise;
  examMode?: boolean;
  independentMode?: boolean;
  hasVariantExercise?: boolean;
  lessonExerciseIds?: string[];
  standalone?: boolean;
}

export async function recordCodingAttemptToDb(
  attempt: CodingAttempt,
  lessonExerciseIdsOverride?: string[],
  options?: { recordWrongChoice?: boolean },
): Promise<void> {
  const indexedCore = getLessonCoreRequiredExerciseIds(attempt.lessonId);
  const fallbackExercises = getExercisesForLesson(attempt.lessonId)
    .filter((ex) => !ex.variantOfExerciseId)
    .map((ex) => ex.id);
  const requiredExerciseIds =
    indexedCore.length > 0
      ? indexedCore
      : lessonExerciseIdsOverride && lessonExerciseIdsOverride.length > 0
        ? lessonExerciseIdsOverride
        : fallbackExercises.length > 0
          ? fallbackExercises
          : [attempt.exerciseId];
  const variantsByCoreId = getLessonVariantsMap(attempt.lessonId);
  const gateId = getLessonMasteryGateId(attempt.lessonId);

  await db.transaction(
    'rw',
    curriculumProgressTables,
    async () => {
      if (options?.recordWrongChoice) {
        await recordExerciseChoiceWrongAttempt(attempt.exerciseId, attempt.lessonId);
      }
      await db.codingAttempts.put(attempt);
      const progress = await readCurriculumProgress();
      const lessonStates = progress.exerciseStates.filter((st) => st.lessonId === attempt.lessonId);
      const updated = applyCodingAttemptToProgress({
        existing: progress.lessonProgress.find((lesson) => lesson.lessonId === attempt.lessonId),
        attempt,
        requiredExerciseIds,
        passedGateAssessment: Boolean(gateId && progress.completedRefIds.has(gateId)),
        allAttemptsForLesson: progress.codingAttempts.filter((item) => item.lessonId === attempt.lessonId),
        taintedExerciseIds: progress.taintedExerciseIds,
        variantsByOriginal: variantsByCoreId,
        exerciseStates: lessonStates,
      });
      await db.lessonProgress.put(updated);
      if (attempt.passed) {
        await recordStudySessionActivity({
          activityRefId: attempt.lessonId,
          minutesSpent: 15,
          completedAt: attempt.createdAt,
        });
      }
    },
  );
}

export function ExerciseCard({
  exercise,
  examMode = false,
  independentMode = false,
  hasVariantExercise,
  lessonExerciseIds,
  standalone = false,
}: ExerciseCardProps) {
  const variantsMap = getLessonVariantsMap(exercise.lessonId);
  const resolvedHasVariantExercise =
    hasVariantExercise ?? Object.keys(variantsMap).length > 0;
  const firstVariantId = variantsMap[exercise.id]?.[0];

  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [hasRevealedExplanation, setHasRevealedExplanation] = useState(false);
  const [wrongChoiceCount, setWrongChoiceCount] = useState(0);
  const [hasPassedMcqBefore, setHasPassedMcqBefore] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState(false);
  const [mcqFeedback, setMcqFeedback] = useState<{
    checked: boolean;
    passed: boolean;
  }>({ checked: false, passed: false });

  const isMcqOrPredict =
    exercise.modality === 'MCQ' || exercise.modality === 'PREDICT_OUTPUT';

  useEffect(() => {
    // Coding exercises hydrate inside CodePlaygroundPanel via readExerciseHydrationState (avoid duplicate IDB reads)
    if (!isMcqOrPredict) return;
    let active = true;
    void ensureInitializedStorage()
      .then(async () => {
        const [persisted, priorAttempts] = await Promise.all([
          db.exerciseStates.get(exercise.id),
          db.codingAttempts.where('exerciseId').equals(exercise.id).toArray(),
        ]);
        if (!active) return;
        if (persisted?.usedSolutionReveal) {
          setHasRevealedExplanation(true);
        }
        if ((persisted?.wrongChoiceAttempts ?? 0) > 0) {
          setWrongChoiceCount(persisted!.wrongChoiceAttempts);
        }
        const latestPassing = priorAttempts
          .filter((a) => a.passed)
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];
        if (latestPassing) {
          setHasPassedMcqBefore(true);
          const optMatch = /^selected_option=(\d+)$/.exec(latestPassing.code);
          if (optMatch) {
            setSelectedOption(Number(optMatch[1]));
          }
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [exercise.id, isMcqOrPredict]);

  const handleCheckMcq = async () => {
    if (selectedOption === null || saving) return;
    const passed = selectedOption === exercise.correctOptionIndex;
    const priorTainted = hasRevealedExplanation || wrongChoiceCount > 0;
    setMcqFeedback({ checked: false, passed: false });
    setSaveError(false);
    setSaving(true);

    const attempt: CodingAttempt = {
      id: `att-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      exerciseId: exercise.id,
      lessonId: exercise.lessonId,
      code: `selected_option=${selectedOption}`,
      passed,
      passedTests: passed ? 1 : 0,
      totalTests: 1,
      stdout: exercise.optionsVi?.[selectedOption] ?? '',
      stderr: passed ? '' : 'Dự đoán chưa khớp với đáp án đúng.',
      maxHintLevelUsed: hasRevealedExplanation ? 6 : 0,
      usedSolutionReveal: priorTainted,
      durationMs: 1,
      createdAt: new Date().toISOString(),
    };

    try {
      await recordCodingAttemptToDb(attempt, lessonExerciseIds, {
        recordWrongChoice: !passed,
      });
      if (!passed) {
        setWrongChoiceCount((c) => c + 1);
      } else {
        setHasPassedMcqBefore(true);
      }
      setMcqFeedback({ checked: true, passed });
    } catch {
      setSaveError(true);
    } finally {
      setSaving(false);
    }
  };

  const handleRevealMcqExplanation = () => {
    setHasRevealedExplanation(true);
    void recordExerciseHintReveal(exercise.id, exercise.lessonId, 6, true).catch(() => {});
  };

  const HeadingTag = standalone ? 'h1' : 'h3';

  // Standalone Coding Practice -> 2-Pane Split IDE on Desktop, 3-Tab on Mobile, Zero Card-in-Card
  if (standalone && !isMcqOrPredict) {
    const problemCard = (
      <div className="surface-card p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-2 pb-3 border-b" style={{ borderColor: 'var(--border-hairline)' }}>
          <div className="space-y-1">
            {exercise.variantOfExerciseId && (
              <span
                className="inline-block rounded px-2 py-0.5 text-[11px] font-semibold"
                style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent)' }}
              >
                Bài tập biến thể (Tự luyện thêm / Khôi phục tính tự lực cho Mastery)
              </span>
            )}
            <h1 className="text-xl font-semibold m-0 leading-snug">
              <MarkdownLesson inline content={exercise.titleVi} />
            </h1>
          </div>
          <span
            className="rounded border px-2 py-0.5 text-xs font-mono tabular-nums"
            style={{
              backgroundColor: 'var(--bg-subtle)',
              borderColor: 'var(--border-hairline)',
              color: 'var(--text-secondary)',
            }}
          >
            {exercise.level} · {exercise.modality} · ~{exercise.estMinutes} phút
          </span>
        </div>

        <MarkdownLesson content={exercise.promptMarkdownVi} />
      </div>
    );

    return (
      <article className="space-y-4">
        <CodePlaygroundPanel
          key={exercise.id}
          titleVi={`Bài code ${exercise.level}: ${exercise.titleVi}`}
          initialCode={exercise.starterCode ?? ''}
          initialStdin={exercise.stdinDefault ?? ''}
          executionRuntime={exercise.executionRuntime}
          requiredPackages={exercise.requiredPackages}
          exercise={exercise}
          examMode={examMode}
          independentMode={independentMode}
          hasVariantExercise={resolvedHasVariantExercise}
          variantHref={firstVariantId ? `/practice/${firstVariantId}` : undefined}
          embeddedInExercise
          layoutMode="split"
          problemSlot={problemCard}
          onAttemptRecorded={(attempt) => recordCodingAttemptToDb(attempt, lessonExerciseIds)}
        />
      </article>
    );
  }

  return (
    <article className="surface-card p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="space-y-1">
          {exercise.variantOfExerciseId && (
            <span
              className="inline-block rounded px-2 py-0.5 text-[11px] font-semibold"
              style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent)' }}
            >
              Bài tập biến thể (Tự luyện thêm / Khôi phục tính tự lực cho Mastery)
            </span>
          )}
          <HeadingTag className={standalone ? 'text-xl font-semibold m-0' : 'text-base font-semibold m-0'}>
            <MarkdownLesson inline content={exercise.titleVi} />
          </HeadingTag>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {isMcqOrPredict && hasPassedMcqBefore && (
            <span
              className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-semibold"
              style={{ backgroundColor: 'var(--success-soft)', color: 'var(--success)' }}
            >
              <CheckCircle2 size={12} strokeWidth={1.75} aria-hidden="true" />
              <span>Đã vượt qua câu hỏi này</span>
            </span>
          )}
          <span className="text-xs font-mono tabular-nums" style={{ color: 'var(--text-muted)' }}>
            {exercise.level} · {exercise.modality} · ~{exercise.estMinutes} phút
          </span>
        </div>
      </div>

      <MarkdownLesson content={exercise.promptMarkdownVi} />

      {isMcqOrPredict && exercise.optionsVi ? (
        <div className="space-y-3">
          <div
            role="radiogroup"
            aria-label={exercise.titleVi.replace(/`/g, '')}
            aria-busy={saving}
            className="space-y-2"
          >
            {exercise.optionsVi.map((opt, idx) => (
              <label
                key={idx}
                className="flex items-start gap-2.5 rounded-md border p-3 text-sm cursor-pointer"
                style={{
                  borderColor:
                    selectedOption === idx ? 'var(--accent)' : 'var(--border-hairline)',
                  backgroundColor:
                    selectedOption === idx ? 'var(--accent-soft)' : 'var(--bg-surface)',
                }}
              >
                <input
                  type="radio"
                  name={`ex-${exercise.id}`}
                  checked={selectedOption === idx}
                  disabled={saving}
                  onChange={() => {
                    setSelectedOption(idx);
                    setMcqFeedback({ checked: false, passed: false });
                    setSaveError(false);
                  }}
                  className="mt-1"
                />
                <MarkdownLesson inline content={opt} />
              </label>
            ))}
          </div>

          <button
            type="button"
            className="btn-primary"
            disabled={selectedOption === null || saving}
            onClick={handleCheckMcq}
          >
            {saving ? 'Đang lưu tiến độ…' : 'Kiểm tra dự đoán'}
          </button>

          {saveError && (
            <p role="alert" className="text-sm" style={{ color: 'var(--danger)' }}>
              Chưa lưu được lần làm bài. Hãy kiểm tra lại dự đoán để thử lưu lần nữa.
            </p>
          )}

          {mcqFeedback.checked && (
            <div
              role="status"
              className="flex items-start gap-2 rounded-md border p-3 text-sm"
              style={{
                borderColor: mcqFeedback.passed ? 'var(--success)' : 'var(--danger)',
                backgroundColor: mcqFeedback.passed
                  ? 'var(--success-soft)'
                  : 'var(--danger-soft)',
              }}
            >
              {mcqFeedback.passed ? (
                <CheckCircle2 size={18} strokeWidth={1.75} className="shrink-0 mt-0.5" aria-hidden="true" />
              ) : (
                <XCircle size={18} strokeWidth={1.75} className="shrink-0 mt-0.5" aria-hidden="true" />
              )}
              <div className="space-y-2">
                <div className="font-semibold">
                  {mcqFeedback.passed
                    ? hasRevealedExplanation
                      ? resolvedHasVariantExercise
                        ? 'Đúng rồi (đã mở giải thích trước khi chọn lại — không tính tự giải độc lập; hãy tự giải bài biến thể bên dưới nếu muốn khôi phục điểm tự lực cho MASTERED).'
                        : 'Đúng rồi (đã mở giải thích trước khi chọn lại — không tính tự giải độc lập; bài tập vẫn đạt để mở khóa bài tiếp theo, nhưng bài học này chưa có bài biến thể khôi phục nên trạng thái MASTERED sẽ bị khóa tới khi có biến thể hoặc đặt lại tiến độ).'
                      : wrongChoiceCount > 0
                        ? resolvedHasVariantExercise
                          ? 'Đúng rồi (đã chọn sai ở lần thử trước — hoàn thành câu hỏi nhưng cần tự giải bài biến thể nếu muốn khôi phục điểm tự lực cho MASTERED).'
                          : 'Đúng rồi (đã chọn sai ở lần thử trước — bài tập vẫn đạt để mở khóa bài tiếp theo, nhưng bài học này chưa có bài biến thể khôi phục nên trạng thái MASTERED sẽ bị khóa tới khi có biến thể hoặc đặt lại tiến độ).'
                        : 'Chính xác! Đã ghi nhận thực hành độc lập.'
                    : 'Chưa đúng — hãy trace lại từng dòng code trước khi thử lại hoặc mở giải thích.'}
                </div>
                {mcqFeedback.passed && (hasRevealedExplanation || wrongChoiceCount > 0) && firstVariantId && standalone && (
                  <Link href={`/practice/${firstVariantId}`} className="study-inline-link text-xs">
                    Mở bài tập biến thể khôi phục MASTERED →
                  </Link>
                )}
                {mcqFeedback.passed || hasRevealedExplanation ? (
                  <p className="text-xs m-0" style={{ color: 'var(--text-secondary)' }}>
                    <MarkdownLesson inline content={exercise.explanationVi} />
                  </p>
                ) : (
                  !examMode && (
                    <button
                      type="button"
                      className="btn-secondary text-xs"
                      onClick={handleRevealMcqExplanation}
                    >
                      {resolvedHasVariantExercise
                        ? 'Xem giải thích & đáp án (sẽ khóa điểm tự giải độc lập)'
                        : 'Xem giải thích & đáp án (sẽ khóa điểm tự giải độc lập & MASTERED vì bài chưa có biến thể)'}
                    </button>
                  )
                )}
              </div>
            </div>
          )}
        </div>
      ) : (
        <CodePlaygroundPanel
          key={exercise.id}
          titleVi={`Bài code ${exercise.level}: ${exercise.titleVi}`}
          initialCode={exercise.starterCode ?? ''}
          initialStdin={exercise.stdinDefault ?? ''}
          executionRuntime={exercise.executionRuntime}
          requiredPackages={exercise.requiredPackages}
          exercise={exercise}
          examMode={examMode}
          independentMode={independentMode}
          hasVariantExercise={resolvedHasVariantExercise}
          variantHref={firstVariantId ? `/practice/${firstVariantId}` : undefined}
          embeddedInExercise
          layoutMode="stacked"
          onAttemptRecorded={(attempt) => recordCodingAttemptToDb(attempt, lessonExerciseIds)}
        />
      )}
    </article>
  );
}
