'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { db, ensureInitializedStorage } from '@/lib/storage/db';
import type { LessonProgress } from '@/types/domain';
import { DETAILED_LESSONS, GRAPH_LESSONS, PHASES } from '@/lib/content/curriculum';

const MASTERY_LABELS_VI: Record<string, string> = {
  NOT_STARTED: 'Chưa học',
  LEARNING: 'Đang đọc',
  PRACTICED: 'Đã thực hành',
  ASSESSMENT_PASSED: 'Đạt kiểm tra',
  MASTERED: 'Thành thạo (Mastered)',
  REVIEW_NEEDED: 'Cần ôn tập',
};

export default function LearnCatalogPage() {
  const [selectedPhase, setSelectedPhase] = useState<string>('ALL');
  const [progressMap, setProgressMap] = useState<Record<string, LessonProgress>>({});

  useEffect(() => {
    void ensureInitializedStorage().then(async () => {
      const list = await db.lessonProgress.toArray();
      const map: Record<string, LessonProgress> = {};
      for (const item of list) map[item.lessonId] = item;
      setProgressMap(map);
    });
  }, []);

  const filtered = GRAPH_LESSONS.filter(
    (l) => selectedPhase === 'ALL' || l.phaseId === selectedPhase,
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight m-0">
            Kho bài học có cấu trúc ({GRAPH_LESSONS.length} bài)
          </h1>
          <p className="text-sm mt-1 m-0" style={{ color: 'var(--text-secondary)' }}>
            4 bài đầu thuộc Phase 0–1 đã hoàn thiện đầy đủ cấu trúc 27 điểm + bài tập Pyodide trực
            tiếp.
          </p>
        </div>

        <div>
          <label htmlFor="phase-filter" className="block text-xs font-medium mb-1" style={{ color: 'var(--text-muted)' }}>
            Lọc theo Phase / Track
          </label>
          <select
            id="phase-filter"
            value={selectedPhase}
            onChange={(e) => setSelectedPhase(e.target.value)}
            className="rounded-md border px-3 py-1.5 text-sm"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-strong)',
              color: 'var(--text-primary)',
            }}
          >
            <option value="ALL">Tất cả Phase ({GRAPH_LESSONS.length})</option>
            {PHASES.map((p) => (
              <option key={p.id} value={p.id}>
                {p.titleVi}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="table-scroll-container surface-card">
        <table className="w-full text-sm border-collapse">
          <thead>
            <tr style={{ backgroundColor: 'var(--bg-subtle)' }}>
              <th className="p-3 text-left border-b">Mã & Tên bài học</th>
              <th className="p-3 text-left border-b">Môi trường</th>
              <th className="p-3 text-left border-b">Thời lượng</th>
              <th className="p-3 text-left border-b">Trạng thái Mastery</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((lesson) => {
              const prog = progressMap[lesson.id];
              const state = prog?.masteryState ?? 'NOT_STARTED';
              const hasFullContent = Boolean(DETAILED_LESSONS[lesson.id]);
              return (
                <tr key={lesson.id} className="border-b" style={{ borderColor: 'var(--border-hairline)' }}>
                  <td className="p-3">
                    <Link
                      href={`/learn/${lesson.id}`}
                      className="font-medium no-underline hover:underline"
                    >
                      {lesson.titleVi}
                    </Link>
                    <div className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
                      <span className="font-mono">{lesson.id}</span> ·{' '}
                      {hasFullContent ? 'Đầy đủ 27 điểm + bài tập' : 'Khung lộ trình & tài liệu gốc'}
                    </div>
                  </td>
                  <td className="p-3 text-xs font-mono">{lesson.executionRuntime}</td>
                  <td className="p-3 text-xs tabular-nums">{lesson.estMinutes} phút</td>
                  <td className="p-3 text-xs font-medium">
                    {MASTERY_LABELS_VI[state] ?? state}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
