'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Bookmark, RefreshCw } from 'lucide-react';
import type { LessonProgress, ReviewSchedule } from '@/types/domain';
import { db, ensureInitializedStorage } from '@/lib/storage/db';
import { updateSm2ReviewSchedule } from '@/lib/assessments/mastery';
import { getLessonNode } from '@/lib/content/curriculum';

export default function NotesAndReviewsPage() {
  const [notes, setNotes] = useState<LessonProgress[]>([]);
  const [reviews, setReviews] = useState<ReviewSchedule[]>([]);

  useEffect(() => {
    let active = true;
    void ensureInitializedStorage().then(async () => {
      const [lp, rev] = await Promise.all([
        db.lessonProgress.toArray(),
        db.reviewSchedules.toArray(),
      ]);
      if (!active) return;
      setNotes(lp.filter((item) => item.bookmarked || item.noteMarkdown.trim().length > 0));
      setReviews(rev.sort((a, b) => a.dueAt.localeCompare(b.dueAt)));
    });
    return () => {
      active = false;
    };
  }, []);

  const loadData = async () => {
    await ensureInitializedStorage();
    const [lp, rev] = await Promise.all([
      db.lessonProgress.toArray(),
      db.reviewSchedules.toArray(),
    ]);
    setNotes(lp.filter((item) => item.bookmarked || item.noteMarkdown.trim().length > 0));
    setReviews(rev.sort((a, b) => a.dueAt.localeCompare(b.dueAt)));
  };

  const handleReviewScore = async (item: ReviewSchedule, quality: 1 | 4 | 5) => {
    const updated = updateSm2ReviewSchedule(item, quality);
    await db.reviewSchedules.put(updated);
    await loadData();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight m-0">
          Ghi chú Cá nhân & Hàng đợi Ôn tập SM-2
        </h1>
        <p className="text-sm mt-1 m-0" style={{ color: 'var(--text-secondary)' }}>
          Quản lý các bài đã đánh dấu, ghi chú lỗi hay gặp của riêng bạn và lịch ôn tập ngắt quãng
          SM-2.
        </p>
      </div>

      {/* SM-2 Queue */}
      <section className="surface-card p-5 space-y-3">
        <h2 className="text-base font-semibold m-0 flex items-center gap-2">
          <RefreshCw size={16} aria-hidden="true" style={{ color: 'var(--accent)' }} />
          <span>Hàng đợi Spaced Repetition ({reviews.length} mục)</span>
        </h2>
        {reviews.length === 0 ? (
          <p className="text-sm m-0" style={{ color: 'var(--text-secondary)' }}>
            Chưa có mục ôn tập nào. Khi bạn vượt qua bài kiểm tra hoặc ôn từ vựng ở{' '}
            <Link href="/english">/english</Link>, hệ thống tự lên lịch ôn tại đây.
          </p>
        ) : (
          <div className="space-y-2.5">
            {reviews.map((rev) => (
              <div
                key={rev.id}
                className="surface-subtle p-3 flex flex-wrap items-center justify-between gap-3 text-sm"
              >
                <div>
                  <div className="font-medium">{rev.titleVi}</div>
                  <div className="text-xs tabular-nums" style={{ color: 'var(--text-muted)' }}>
                    Hạn ôn: {rev.dueAt.slice(0, 10)} · Interval: {rev.intervalDays} ngày · Ease:{' '}
                    {rev.easeFactor}
                  </div>
                </div>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    className="btn-secondary text-xs"
                    onClick={() => handleReviewScore(rev, 1)}
                  >
                    Quên (1 ngày)
                  </button>
                  <button
                    type="button"
                    className="btn-primary text-xs"
                    onClick={() => handleReviewScore(rev, 4)}
                  >
                    Nhớ tốt
                  </button>
                  <button
                    type="button"
                    className="btn-secondary text-xs"
                    onClick={() => handleReviewScore(rev, 5)}
                  >
                    Rất chắc
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Bookmarks & Lesson Notes */}
      <section className="surface-card p-5 space-y-3">
        <h2 className="text-base font-semibold m-0 flex items-center gap-2">
          <Bookmark size={16} aria-hidden="true" style={{ color: 'var(--accent)' }} />
          <span>Bài học đã đánh dấu & Ghi chú ({notes.length})</span>
        </h2>
        {notes.length === 0 ? (
          <p className="text-sm m-0" style={{ color: 'var(--text-secondary)' }}>
            Bạn chưa đánh dấu bài hoặc lưu ghi chú nào. Mở bất kỳ bài học nào trong{' '}
            <Link href="/learn">/learn</Link> để ghi chú.
          </p>
        ) : (
          <div className="space-y-3">
            {notes.map((n) => {
              const meta = getLessonNode(n.lessonId);
              return (
                <article key={n.lessonId} className="surface-subtle p-3.5 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <Link href={`/learn/${n.lessonId}`} className="font-semibold text-sm">
                      {meta?.titleVi ?? n.lessonId}
                    </Link>
                    <span className="text-xs font-mono" style={{ color: 'var(--text-muted)' }}>
                      {n.bookmarked ? 'Đã đánh dấu' : 'Có ghi chú'}
                    </span>
                  </div>
                  {n.noteMarkdown && (
                    <pre className="text-xs font-mono whitespace-pre-wrap m-0" style={{ color: 'var(--text-secondary)' }}>
                      {n.noteMarkdown}
                    </pre>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
