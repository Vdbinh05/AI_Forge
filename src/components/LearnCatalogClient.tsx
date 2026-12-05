'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import type { ExecutionRuntime, LessonProgress } from '@/types/domain';
import { GRAPH_LESSONS, PHASES } from '@/lib/content/curriculum';
import { readCurriculumProgress } from '@/lib/storage/curriculumProgress';

const MASTERY_LABELS_VI: Record<string, string> = {
  NOT_STARTED: 'Chưa học',
  LEARNING: 'Đang đọc',
  PRACTICED: 'Đã thực hành',
  ASSESSMENT_PASSED: 'Đạt kiểm tra',
  MASTERED: 'Thành thạo (Mastered)',
  REVIEW_NEEDED: 'Cần ôn tập',
};

const RUNTIME_LABELS: Record<ExecutionRuntime, string> = {
  PYODIDE_BROWSER: 'Trình duyệt',
  LOCAL_PYTHON_CPU: 'Python cục bộ',
  LOCAL_RTX4060_GPU: 'GPU cục bộ',
  LOCAL_WSL2_DOCKER: 'WSL2 + Docker',
};

export function LearnCatalogClient({ authoredIds }: { authoredIds: string[] }) {
  const [selectedPhase, setSelectedPhase] = useState<string>('ALL');
  const [progressMap, setProgressMap] = useState<Record<string, LessonProgress>>({});
  const authoredSet = new Set(authoredIds);

  useEffect(() => {
    let active = true;
    void readCurriculumProgress().then(({ officialLessonProgress: list }) => {
      if (!active) return;
      const map: Record<string, LessonProgress> = {};
      for (const item of list) map[item.lessonId] = item;
      setProgressMap(map);
    });
    return () => {
      active = false;
    };
  }, []);

  const filtered = GRAPH_LESSONS.filter(
    (l) => selectedPhase === 'ALL' || l.phaseId === selectedPhase,
  );

  return (
    <div className="space-y-5">
      <header className="study-page-heading">
        <h1>Kho bài học</h1>
        <p>{authoredIds.length}/{GRAPH_LESSONS.length} bài có nội dung và bài tập thực hành.</p>
      </header>

      <div className="catalog-controls">
        <div className="catalog-filter">
          <label
            htmlFor="phase-filter"
            className="block text-xs font-medium mb-1"
            style={{ color: 'var(--text-muted)' }}
          >
            Giai đoạn hoặc nhánh học
          </label>
          <select
            id="phase-filter"
            value={selectedPhase}
            onChange={(e) => setSelectedPhase(e.target.value)}
          >
            <option value="ALL">Tất cả giai đoạn</option>
            {PHASES.map((p) => (
              <option key={p.id} value={p.id}>
                {p.titleVi}
              </option>
            ))}
          </select>
        </div>
        <p role="status" className="study-muted">{filtered.length} bài</p>
      </div>

      <ul className="catalog-list" aria-label="Các bài học">
        {filtered.map((lesson) => {
          const state = progressMap[lesson.id]?.masteryState ?? 'NOT_STARTED';
          return (
            <li key={lesson.id}>
              <Link href={`/learn/${lesson.id}`} prefetch={false} className="catalog-lesson">
                <span className="catalog-lesson-title">
                  <strong>{lesson.titleVi}</strong>
                  <small>{lesson.id}{!authoredSet.has(lesson.id) && ' · Đang hoàn thiện'}</small>
                </span>
                <span>{RUNTIME_LABELS[lesson.executionRuntime]} · {lesson.estMinutes} phút</span>
                <span data-mastered={state === 'MASTERED' || undefined}>{MASTERY_LABELS_VI[state] ?? state}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
