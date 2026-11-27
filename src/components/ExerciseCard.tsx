'use client';

import { useState } from 'react';
import { CheckCircle2, XCircle } from 'lucide-react';
import type { CodingAttempt, Exercise } from '@/types/domain';
import { db } from '@/lib/storage/db';
import { applyCodingAttemptToProgress } from '@/lib/assessments/mastery';
import { getExercisesForLesson, getAssessmentSpec } from '@/lib/content/curriculum';
import { CodePlaygroundPanel } from '@/components/CodePlaygroundPanel';
import { MarkdownLesson } from '@/components/MarkdownLesson';

export interface ExerciseCardProps {
  exercise: Exercise;
  examMode?: boolean;
  onSolvedChange?: () => void;
}

export async function recordCodingAttemptToDb(attempt: CodingAttempt): Promise<void> {
  await db.codingAttempts.put(attempt);
  const lessonExercises = getExercisesForLesson(attempt.lessonId);
  const requiredExerciseIds = lessonExercises.map((ex) => ex.id);
  const existing = await db.lessonProgress.get(attempt.lessonId);
  const allAttemptsForLesson = await db.codingAttempts
    .where('lessonId')
    .equals(attempt.lessonId)
    .toArray();

  // Check if any gate assessment covering this lesson's phase has been passed
  const assessmentResults = await db.assessmentResults.toArray();
  const phasePrefix = attempt.lessonId.startsWith('lesson-p01') ? 'assess-p01-mastery' : null;
  const passedGateAssessment = phasePrefix
    ? assessmentResults.some((r) => r.assessmentId === phasePrefix && r.passed)
    : false;

  const updated = applyCodingAttemptToProgress({
    existing,
    attempt,
    requiredExerciseIds,
    passedGateAssessment,
    allAttemptsForLesson,
  });

  await db.lessonProgress.put(updated);
}

export function ExerciseCard({ exercise, examMode = false, onSolvedChange }: ExerciseCardProps) {
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [mcqFeedback, setMcqFeedback] = useState<{
    checked: boolean;
    passed: boolean;
  }>({ checked: false, passed: false });

  const isMcqOrPredict =
    exercise.modality === 'MCQ' || exercise.modality === 'PREDICT_OUTPUT';

  const handleCheckMcq = async () => {
    if (selectedOption === null) return;
    const passed = selectedOption === exercise.correctOptionIndex;
    setMcqFeedback({ checked: true, passed });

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
      maxHintLevelUsed: 0,
      usedSolutionReveal: false,
      durationMs: 1,
      createdAt: new Date().toISOString(),
    };

    await recordCodingAttemptToDb(attempt);
    onSolvedChange?.();
  };

  // Ensure any referenced assessment spec lookup keeps tree-shaking safe
  void getAssessmentSpec;

  return (
    <article className="surface-card p-4 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-base font-semibold m-0">{exercise.titleVi}</h3>
        <span className="text-xs font-mono tabular-nums" style={{ color: 'var(--text-muted)' }}>
          {exercise.level} · {exercise.modality} · ~{exercise.estMinutes} phút
        </span>
      </div>

      <MarkdownLesson content={exercise.promptMarkdownVi} />

      {isMcqOrPredict && exercise.optionsVi ? (
        <div className="space-y-3">
          <div role="radiogroup" aria-label={exercise.titleVi} className="space-y-2">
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
                  onChange={() => {
                    setSelectedOption(idx);
                    setMcqFeedback({ checked: false, passed: false });
                  }}
                  className="mt-1"
                />
                <span>{opt}</span>
              </label>
            ))}
          </div>

          <button
            type="button"
            className="btn-primary"
            disabled={selectedOption === null}
            onClick={handleCheckMcq}
          >
            Kiểm tra dự đoán
          </button>

          {mcqFeedback.checked && (
            <div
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
              <div className="space-y-1">
                <div className="font-semibold">
                  {mcqFeedback.passed
                    ? 'Chính xác! Đã ghi nhận thực hành độc lập.'
                    : 'Chưa đúng — hãy trace lại từng dòng code.'}
                </div>
                <p className="text-xs m-0" style={{ color: 'var(--text-secondary)' }}>
                  {exercise.explanationVi}
                </p>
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
          onAttemptRecorded={async (attempt) => {
            await recordCodingAttemptToDb(attempt);
            onSolvedChange?.();
          }}
        />
      )}
    </article>
  );
}
