'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, Code2 } from 'lucide-react';
import type { Exercise } from '@/types/domain';
import { GRAPH_LESSONS, getLessonNode } from '@/lib/content/curriculum';
import { computeIndependentSolvedExerciseIds } from '@/lib/assessments/mastery';
import {
  getLessonCoreRequiredExerciseIds,
  getLessonMasteryGateId,
  getLessonVariantsMap,
} from '@/lib/curriculum/prerequisites';
import { readCurriculumProgress } from '@/lib/storage/curriculumProgress';
import {
  ensureInitializedStorage,
  subscribeLiveQueryWhenVisible,
} from '@/lib/storage/db';
import { MarkdownLesson } from '@/components/MarkdownLesson';
import { RemedialDrillClient } from '@/components/RemedialDrillClient';

export interface ExerciseSummaryItem {
  id: string;
  lessonId: string;
  level: 'L1' | 'L2' | 'L3' | 'L4' | 'L5';
  modality: string;
  titleVi: string;
  estMinutes: number;
}

const ALL_LESSON_IDS = GRAPH_LESSONS.map((l) => l.id);

export function PracticeHubClient({
  exercises,
  initialDrillId = null,
  initialDrillExercises = [],
}: {
  exercises: ExerciseSummaryItem[];
  initialDrillId?: string | null;
  initialDrillExercises?: Exercise[];
}) {
  const [progress, setProgress] = useState<Awaited<ReturnType<typeof readCurriculumProgress>>>();
  const [filterLevel, setFilterLevel] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    let active = true;
    const subscription = ensureInitializedStorage()
      .then(() => {
        if (!active) return;
        return subscribeLiveQueryWhenVisible(readCurriculumProgress, {
          next: (snap) => {
            if (active) setProgress(snap);
          },
        });
      })
      .catch(() => {});
    return () => {
      active = false;
      void subscription.then((sub) => sub?.unsubscribe());
    };
  }, []);

  const independentSolvedSet = useMemo(() => {
    if (!progress) return new Set<string>();
    return computeIndependentSolvedExerciseIds({
      lessonIds: ALL_LESSON_IDS,
      codingAttempts: progress.codingAttempts,
      taintedExerciseIds: progress.taintedExerciseIds,
      exerciseStates: progress.exerciseStates,
      getCoreIds: getLessonCoreRequiredExerciseIds,
      getVariantsMap: getLessonVariantsMap,
      isGatePassed: (lessonId) => {
        const gateId =
          getLessonMasteryGateId(lessonId) ??
          (lessonId === 'lesson-p00-01' ? 'assess-diag-00' : undefined);
        return Boolean(gateId && progress.completedRefIds.has(gateId));
      },
    });
  }, [progress]);

  const attempts = progress?.codingAttempts ?? [];

  const rawQ = searchQuery.trim().toLowerCase();
  const q = rawQ === 'track_da' ? 'track-da' : rawQ;
  const filtered = exercises.filter((ex) => {
    if (filterLevel !== 'ALL' && ex.level !== filterLevel) return false;
    if (!q) return true;
    const lessonNode = getLessonNode(ex.lessonId);
    const lessonPhaseId = lessonNode?.phaseId?.toLowerCase() ?? '';
    const lessonTitle = lessonNode?.titleVi?.toLowerCase() ?? '';
    return (
      ex.titleVi.toLowerCase().includes(q) ||
      ex.id.toLowerCase().includes(q) ||
      ex.lessonId.toLowerCase().includes(q) ||
      lessonPhaseId.includes(q) ||
      lessonTitle.includes(q)
    );
  });

  const solvedIndependentCount = exercises.filter((ex) => independentSolvedSet.has(ex.id)).length;

  return (
    <div className="space-y-5">
      {initialDrillId && (
        <section className="surface-card p-5">
          <RemedialDrillClient
            drillId={initialDrillId}
            anchoredExercises={initialDrillExercises}
          />
        </section>
      )}
      <header className="study-page-heading">
        <div>
          <h1>Luyện tập L1–L5 ({exercises.length} bài rèn tư duy độc lập)</h1>
          <p>
            Từ điền khuyết (L1), dự đoán kết quả không chạy máy (L2), viết hàm (L3), gỡ lỗi (L4) đến tự viết từ trang trắng (L5).
          </p>
        </div>
        <span className="font-mono text-xs tabular-nums" style={{ color: 'var(--text-muted)' }}>
          Đã tự giải độc lập: {solvedIndependentCount}/{exercises.length}
        </span>
      </header>

      <div className="catalog-controls">
        <div className="catalog-filter">
          <label
            htmlFor="level-filter"
            className="block text-xs font-medium mb-1"
            style={{ color: 'var(--text-muted)' }}
          >
            Lọc cấp độ
          </label>
          <select
            id="level-filter"
            value={filterLevel}
            onChange={(e) => setFilterLevel(e.target.value)}
          >
            <option value="ALL">Tất cả ({exercises.length})</option>
            <option value="L1">L1 · Nhận biết / Điền khuyết</option>
            <option value="L2">L2 · Dự đoán output</option>
            <option value="L3">L3 · Có khung hướng dẫn</option>
            <option value="L4">L4 · Tìm và sửa lỗi</option>
            <option value="L5">L5 · Tự viết từ đầu</option>
          </select>
        </div>

        <div className="catalog-filter">
          <label
            htmlFor="exercise-search-filter"
            className="block text-xs font-medium mb-1"
            style={{ color: 'var(--text-muted)' }}
          >
            Tìm theo chủ đề, bài học hoặc nhánh (vd: track-da, sqlite)
          </label>
          <input
            id="exercise-search-filter"
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Ví dụ: alias, broadcast, sqlite, track-da..."
          />
        </div>

        <p role="status" className="study-muted pb-2 font-mono text-xs tabular-nums">
          {filtered.length} bài tập
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filtered.map((ex) => {
          const exAttempts = attempts.filter((a) => a.exerciseId === ex.id);
          const independentPass = independentSolvedSet.has(ex.id);
          const rawPassed = exAttempts.some((a) => a.passed);
          const parentLesson = getLessonNode(ex.lessonId);
          return (
            <article key={ex.id} className="surface-card p-4 flex flex-col justify-between gap-3">
              <div className="space-y-1.5">
                <div
                  className="flex items-center justify-between gap-2 text-xs font-mono tabular-nums"
                  style={{ color: 'var(--text-muted)' }}
                >
                  <span>
                    {ex.level} · {ex.modality}
                  </span>
                  <span>~{ex.estMinutes} phút</span>
                </div>
                <h2 className="text-base font-semibold m-0">
                  <MarkdownLesson inline content={ex.titleVi} />
                </h2>
                <div className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                  Thuộc bài:{' '}
                  <Link href={`/learn/${ex.lessonId}`} style={{ color: 'var(--accent)' }}>
                    {parentLesson?.titleVi ?? ex.lessonId}
                  </Link>
                </div>
              </div>

              <div
                className="flex items-center justify-between gap-2 pt-2.5 border-t"
                style={{ borderColor: 'var(--border-hairline)' }}
              >
                <span
                  className="text-xs inline-flex items-center gap-1.5"
                  style={{
                    color: independentPass
                      ? 'var(--success)'
                      : rawPassed
                        ? 'var(--warning)'
                        : 'var(--text-muted)',
                  }}
                >
                  <CheckCircle2 size={14} strokeWidth={1.5} aria-hidden="true" />
                  {independentPass
                    ? 'Đã giải độc lập'
                    : rawPassed
                      ? 'Đã đạt (có gợi ý sâu)'
                      : exAttempts.length > 0
                        ? `${exAttempts.length} lần thử`
                        : 'Chưa làm'}
                </span>
                <Link href={`/practice/${ex.id}`} className="btn-primary text-xs no-underline">
                  <Code2 size={14} strokeWidth={1.5} aria-hidden="true" />
                  <span>Mở bài tập</span>
                </Link>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
