'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, Code2 } from 'lucide-react';
import type { CodingAttempt } from '@/types/domain';
import { db, ensureInitializedStorage } from '@/lib/storage/db';
import { MarkdownLesson } from '@/components/MarkdownLesson';

export interface ExerciseSummaryItem {
  id: string;
  lessonId: string;
  level: 'L1' | 'L2' | 'L3' | 'L4' | 'L5';
  modality: string;
  titleVi: string;
  estMinutes: number;
}

export function PracticeHubClient({ exercises }: { exercises: ExerciseSummaryItem[] }) {
  const [attempts, setAttempts] = useState<CodingAttempt[]>([]);
  const [filterLevel, setFilterLevel] = useState<string>('ALL');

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

  const filtered = exercises.filter(
    (ex) => filterLevel === 'ALL' || ex.level === filterLevel,
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight m-0">
            Luyện tập L1–L5 ({exercises.length} bài chống lệ thuộc AI)
          </h1>
          <p className="text-sm mt-1 m-0" style={{ color: 'var(--text-secondary)' }}>
            Từ điền khuyết (L1), dự đoán output không chạy máy (L2), viết hàm stdin (L3), sửa lỗi
            (L4) đến tự code từ đầu (L5).
          </p>
        </div>

        <div>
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
            className="rounded-md border px-3 py-1.5 text-sm"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-strong)',
              color: 'var(--text-primary)',
            }}
          >
            <option value="ALL">Tất cả ({exercises.length})</option>
            <option value="L1">L1 · Nhận biết / Điền khuyết</option>
            <option value="L2">L2 · Dự đoán output</option>
            <option value="L3">L3 · Có khung hướng dẫn</option>
            <option value="L4">L4 · Tìm và sửa lỗi</option>
            <option value="L5">L5 · Tự viết từ đầu</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filtered.map((ex) => {
          const exAttempts = attempts.filter((a) => a.exerciseId === ex.id);
          const independentPass = exAttempts.some((a) => a.passed && !a.usedSolutionReveal);
          return (
            <article key={ex.id} className="surface-card p-4 flex flex-col justify-between gap-3">
              <div className="space-y-1.5">
                <div
                  className="flex items-center justify-between gap-2 text-xs font-mono"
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
                  Thuộc bài: <Link href={`/learn/${ex.lessonId}`}>{ex.lessonId}</Link>
                </div>
              </div>

              <div
                className="flex items-center justify-between gap-2 pt-2 border-t"
                style={{ borderColor: 'var(--border-hairline)' }}
              >
                <span
                  className="text-xs inline-flex items-center gap-1"
                  style={{ color: independentPass ? 'var(--success)' : 'var(--text-muted)' }}
                >
                  <CheckCircle2 size={14} aria-hidden="true" />
                  {independentPass
                    ? 'Đã giải độc lập'
                    : exAttempts.length > 0
                      ? `${exAttempts.length} lần thử`
                      : 'Chưa làm'}
                </span>
                <Link href={`/practice/${ex.id}`} className="btn-primary text-xs no-underline">
                  <Code2 size={14} aria-hidden="true" />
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
