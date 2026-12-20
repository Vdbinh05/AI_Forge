'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import type { ExecutionRuntime, LearningPath, LessonProgress } from '@/types/domain';
import { GRAPH_LESSONS, PHASES } from '@/lib/content/curriculum';
import { ensureInitializedStorage, subscribeLiveQueryWhenVisible } from '@/lib/storage/db';
import { readCurriculumProgress } from '@/lib/storage/curriculumProgress';
import { resolveActiveLearningPath } from '@/lib/scheduling/planner';
import {
  LEARNING_PATH_META_VI,
  buildScheduleFromSnapshot,
  stripActivityPartSuffix,
} from '@/components/adaptiveScheduleUi';
import { PageFoldBadge } from '@/components/ForgeMotifs';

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
  const [searchText, setSearchText] = useState('');
  const [progressMap, setProgressMap] = useState<Record<string, LessonProgress>>({});
  const [currentLessonId, setCurrentLessonId] = useState<string | null>(null);
  const [activePath, setActivePath] = useState<LearningPath>('AI_ENGINEER');
  const authoredSet = new Set(authoredIds);

  useEffect(() => {
    let active = true;
    const subscription = ensureInitializedStorage()
      .then(() => {
        if (!active) return;
        return subscribeLiveQueryWhenVisible(readCurriculumProgress, {
          next: (snapshot) => {
            if (!active) return;
            const map: Record<string, LessonProgress> = {};
            for (const item of snapshot.officialLessonProgress) {
              map[item.lessonId] = item;
            }
            setProgressMap(map);
            const schedule = buildScheduleFromSnapshot(snapshot);
            setActivePath(
              schedule.learningPath ??
                resolveActiveLearningPath({
                  learningPath: snapshot.profile?.learningPath,
                  activeCareerTargetId: snapshot.profile?.activeCareerTargetId,
                }),
            );
            setCurrentLessonId(
              schedule.nextRecommendedRefId
                ? stripActivityPartSuffix(schedule.nextRecommendedRefId)
                : null,
            );
          },
        });
      })
      .catch(() => {});
    return () => {
      active = false;
      void subscription.then((sub) => sub?.unsubscribe());
    };
  }, []);

  const query = searchText.trim().toLowerCase();
  const normalizedQuery = query === 'track_da' ? 'track-da' : query;
  const filtered = GRAPH_LESSONS.filter((lesson) => {
    if (selectedPhase !== 'ALL' && lesson.phaseId !== selectedPhase) return false;
    if (!normalizedQuery) return true;
    return (
      lesson.titleVi.toLowerCase().includes(normalizedQuery) ||
      lesson.titleEn.toLowerCase().includes(normalizedQuery) ||
      lesson.id.toLowerCase().includes(normalizedQuery) ||
      lesson.phaseId.toLowerCase().includes(normalizedQuery)
    );
  });

  return (
    <div className="space-y-5">
      <header className="study-page-heading">
        <div>
          <h1>Kho bài học</h1>
          <p>
            {authoredIds.length}/{GRAPH_LESSONS.length} bài học chuyên sâu có lý thuyết đối chiếu C++ → Python và bài tập L1–L5 · Nhánh đang chọn:{' '}
            <strong>{LEARNING_PATH_META_VI[activePath].titleVi}</strong>.
          </p>
        </div>
        {currentLessonId && currentLessonId.startsWith('lesson-') && (
          <Link href={`/learn/${currentLessonId}`} className="btn-secondary text-xs">
            Mở bài đang học ({currentLessonId})
          </Link>
        )}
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
            <option value="ALL">Tất cả giai đoạn ({GRAPH_LESSONS.length} bài)</option>
            {PHASES.map((p) => {
              const count = GRAPH_LESSONS.filter((l) => l.phaseId === p.id).length;
              return (
                <option key={p.id} value={p.id}>
                  {p.titleVi} ({count} bài)
                </option>
              );
            })}
          </select>
        </div>

        <div className="catalog-filter">
          <label
            htmlFor="lesson-quick-filter"
            className="block text-xs font-medium mb-1"
            style={{ color: 'var(--text-muted)' }}
          >
            Lọc nhanh theo tên, mã bài hoặc nhánh (vd: track-da, SQL, NumPy)
          </label>
          <input
            id="lesson-quick-filter"
            type="search"
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            placeholder="Ví dụ: NumPy, SQL, track-da, lesson-da-01..."
          />
        </div>

        <p role="status" className="study-muted pb-2 font-mono text-xs tabular-nums">
          {filtered.length} bài
        </p>
      </div>

      <ul className="catalog-list" aria-label="Các bài học">
        {filtered.map((lesson) => {
          const state = progressMap[lesson.id]?.masteryState ?? 'NOT_STARTED';
          const isCurrent = lesson.id === currentLessonId;
          return (
            <li
              key={lesson.id}
              style={{
                backgroundColor: isCurrent ? 'var(--accent-soft)' : undefined,
              }}
            >
              <Link href={`/learn/${lesson.id}`} prefetch={false} className="catalog-lesson">
                <span className="catalog-lesson-title">
                  <span className="flex flex-wrap items-center gap-2">
                    <strong>{lesson.titleVi}</strong>
                    {isCurrent && <PageFoldBadge label="Đang học" />}
                  </span>
                  <small>
                    {lesson.id} · {lesson.phaseId}
                    {!authoredSet.has(lesson.id) && ' · Đang hoàn thiện'}
                  </small>
                </span>
                <span className="font-mono text-xs tabular-nums">
                  {RUNTIME_LABELS[lesson.executionRuntime]} · {lesson.estMinutes} phút
                </span>
                <span
                  data-mastered={state === 'MASTERED' || undefined}
                  style={{
                    color:
                      state === 'PRACTICED' || state === 'ASSESSMENT_PASSED'
                        ? 'var(--accent)'
                        : state === 'LEARNING'
                          ? 'var(--text-primary)'
                          : undefined,
                    fontWeight: state !== 'NOT_STARTED' ? 500 : undefined,
                  }}
                >
                  {MASTERY_LABELS_VI[state] ?? state}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
