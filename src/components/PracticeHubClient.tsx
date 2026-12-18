'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, Code2 } from 'lucide-react';
import type { CodingAttempt, Exercise } from '@/types/domain';
import { getLessonNode } from '@/lib/content/curriculum';
import { db, ensureInitializedStorage } from '@/lib/storage/db';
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

export function PracticeHubClient({
  exercises,
  initialDrillId = null,
  initialDrillExercises = [],
}: {
  exercises: ExerciseSummaryItem[];
  initialDrillId?: string | null;
  initialDrillExercises?: Exercise[];
}) {
  const [attempts, setAttempts] = useState<CodingAttempt[]>([]);
  const [filterLevel, setFilterLevel] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    let active = true;
    void ensureInitializedStorage().then(async () => {
      const all = await db.codingAttempts.toArray();
      if (!active) return;
      setAttempts(all);
    });
    return () => {
      active = false;
    };
  }, []);

  const rawQ = searchQuery.trim().toLowerCase();
  const q = rawQ === 'track_da' ? 'track-da' : rawQ;
  const filtered = exercises.filter((ex) => {
    if (filterLevel !== 'ALL' && ex.level !== filterLevel) return false;
    if (!q) return true;
    const lessonPhaseId = getLessonNode(ex.lessonId)?.phaseId?.toLowerCase() ?? '';
    return (
      ex.titleVi.toLowerCase().includes(q) ||
      ex.id.toLowerCase().includes(q) ||
      ex.lessonId.toLowerCase().includes(q) ||
      lessonPhaseId.includes(q)
    );
  });

  const solvedIndependentCount = exercises.filter((ex) =>
    attempts.some((a) => a.exerciseId === ex.id && a.passed && !a.usedSolutionReveal),
  ).length;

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
            Tìm theo chủ đề, mã bài học hoặc nhánh (vd: track-da, sqlite)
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
          const independentPass = exAttempts.some((a) => a.passed && !a.usedSolutionReveal);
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
                    {ex.lessonId}
                  </Link>
                </div>
              </div>

              <div
                className="flex items-center justify-between gap-2 pt-2.5 border-t"
                style={{ borderColor: 'var(--border-hairline)' }}
              >
                <span
                  className="text-xs inline-flex items-center gap-1.5"
                  style={{ color: independentPass ? 'var(--success)' : 'var(--text-muted)' }}
                >
                  <CheckCircle2 size={14} strokeWidth={1.5} aria-hidden="true" />
                  {independentPass
                    ? 'Đã giải độc lập'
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
