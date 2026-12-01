'use client';

import { useState } from 'react';
import { CheckCircle2, XCircle } from 'lucide-react';
import type { CodingAttempt, Exercise } from '@/types/domain';
import { db } from '@/lib/storage/db';
import { curriculumProgressTables, readCurriculumProgress } from '@/lib/storage/curriculumProgress';
import { applyCodingAttemptToProgress } from '@/lib/assessments/mastery';
import { getExercisesForLesson } from '@/lib/content/curriculum';
import { getLessonMasteryGateId } from '@/lib/curriculum/prerequisites';
import { CodePlaygroundPanel } from '@/components/CodePlaygroundPanel';
import { MarkdownLesson } from '@/components/MarkdownLesson';

export interface ExerciseCardProps {
  exercise: Exercise;
  examMode?: boolean;
  lessonExerciseIds?: string[];
}

export async function recordCodingAttemptToDb(
  attempt: CodingAttempt,
  lessonExerciseIdsOverride?: string[],
): Promise<void> {
  const fallbackExercises = getExercisesForLesson(attempt.lessonId).map((ex) => ex.id);
  const requiredExerciseIds =
    lessonExerciseIdsOverride && lessonExerciseIdsOverride.length > 0
      ? lessonExerciseIdsOverride
      : fallbackExercises.length > 0
        ? fallbackExercises
        : [attempt.exerciseId];
  const gateId = getLessonMasteryGateId(attempt.lessonId);

  await db.transaction(
    'rw',
    curriculumProgressTables,
    async () => {
      await db.codingAttempts.put(attempt);
      const progress = await readCurriculumProgress();
      const updated = applyCodingAttemptToProgress({
        existing: progress.lessonProgress.find((lesson) => lesson.lessonId === attempt.lessonId),
        attempt,
        requiredExerciseIds,
        passedGateAssessment: Boolean(gateId && progress.completedRefIds.has(gateId)),
        allAttemptsForLesson: progress.codingAttempts.filter((item) => item.lessonId === attempt.lessonId),
      });
      await db.lessonProgress.put(updated);
    },
  );
}

export function ExerciseCard({
  exercise,
  examMode = false,
  lessonExerciseIds,
}: ExerciseCardProps) {
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [hasRevealedExplanation, setHasRevealedExplanation] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState(false);
  const [mcqFeedback, setMcqFeedback] = useState<{
    checked: boolean;
    passed: boolean;
  }>({ checked: false, passed: false });

  const isMcqOrPredict =
    exercise.modality === 'MCQ' || exercise.modality === 'PREDICT_OUTPUT';

  const handleCheckMcq = async () => {
    if (selectedOption === null || saving) return;
    const passed = selectedOption === exercise.correctOptionIndex;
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
      usedSolutionReveal: hasRevealedExplanation,
      durationMs: 1,
      createdAt: new Date().toISOString(),
    };

    try {
      await recordCodingAttemptToDb(attempt, lessonExerciseIds);
      setMcqFeedback({ checked: true, passed });
    } catch {
      setSaveError(true);
    } finally {
      setSaving(false);
    }
  };

  return (
    <article className="surface-card p-4 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-base font-semibold m-0">
          <MarkdownLesson inline content={exercise.titleVi} />
        </h3>
        <span className="text-xs font-mono tabular-nums" style={{ color: 'var(--text-muted)' }}>
          {exercise.level} · {exercise.modality} · ~{exercise.estMinutes} phút
        </span>
      </div>

      <MarkdownLesson content={exercise.promptMarkdownVi} />

      {isMcqOrPredict && exercise.optionsVi ? (
        <div className="space-y-3">
          <div role="radiogroup" aria-label={exercise.titleVi} aria-busy={saving} className="space-y-2">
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

          {saveError && <p role="alert">Chưa lưu được lần làm bài. Hãy kiểm tra lại dự đoán để thử lưu lần nữa.</p>}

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
                <CheckCircle2 size={18} className="shrink-0 mt-0.5" aria-hidden="true" />
              ) : (
                <XCircle size={18} className="shrink-0 mt-0.5" aria-hidden="true" />
              )}
              <div className="space-y-2">
                <div className="font-semibold">
                  {mcqFeedback.passed
                    ? hasRevealedExplanation
                      ? 'Đúng rồi (đã mở giải thích trước khi chọn lại — không tính tự giải độc lập).'
                      : 'Chính xác! Đã ghi nhận thực hành độc lập.'
                    : 'Chưa đúng — hãy trace lại từng dòng code trước khi thử lại hoặc mở giải thích.'}
                </div>
                {mcqFeedback.passed || hasRevealedExplanation ? (
                  <p className="text-xs m-0" style={{ color: 'var(--text-secondary)' }}>
                    <MarkdownLesson inline content={exercise.explanationVi} />
                  </p>
                ) : (
                  !examMode && (
                    <button
                      type="button"
                      className="btn-secondary text-xs"
                      onClick={() => setHasRevealedExplanation(true)}
                    >
                      Xem giải thích &amp; đáp án (sẽ khóa điểm tự giải độc lập)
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
          onAttemptRecorded={(attempt) => recordCodingAttemptToDb(attempt, lessonExerciseIds)}
        />
      )}
    </article>
  );
}
