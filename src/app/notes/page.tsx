'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight, Bookmark, RefreshCw } from 'lucide-react';
import type { LessonProgress, ReviewSchedule } from '@/types/domain';
import {
  db,
  ensureInitializedStorage,
  subscribeLiveQueryWhenVisible,
} from '@/lib/storage/db';
import {
  getVietnamStudyDayKey,
  isSm2ScheduleDue,
  parseSm2DueMs,
  prioritizeSm2Backlog,
  resolveSm2ReviewItemHref,
  updateSm2ReviewSchedule,
} from '@/lib/assessments/mastery';
import { GLOSSARY, GRAPH_ASSESSMENTS, getLessonNode } from '@/lib/content/curriculum';
import { MarkdownLesson } from '@/components/MarkdownLesson';

const SM2_BATCH_SIZE = 15;
const GLOSSARY_BY_VOCAB_ID = new Map(GLOSSARY.map((g) => [`vocab-${g.id}`, g]));

function resolveQuickRecallPreview(rev: ReviewSchedule): string | null {
  const vocab = GLOSSARY_BY_VOCAB_ID.get(rev.itemId);
  if (vocab) {
    return `**${vocab.termVi}**: ${vocab.definitionVi}${vocab.cppAnalogyVi ? ` · *C++:* ${vocab.cppAnalogyVi}` : ''}`;
  }
  const lesson = getLessonNode(rev.itemId);
  if (lesson) {
    return `Bài học: **${lesson.titleVi}** (${lesson.phaseId} · ~${lesson.estMinutes} phút). Hãy tự tóm tắt lại khái niệm cốt lõi trước khi chấm điểm ghi nhớ.`;
  }
  const gate = GRAPH_ASSESSMENTS.find((a) => a.id === rev.itemId);
  if (gate) {
    return `Cổng kiểm tra: **${gate.titleVi}** (${gate.phaseId}). Tự nhẩm lại các công thức/quy tắc trọng tâm của Phase trước khi đánh giá.`;
  }
  return null;
}

export default function NotesAndReviewsPage() {
  const [notes, setNotes] = useState<LessonProgress[]>([]);
  const [reviews, setReviews] = useState<ReviewSchedule[]>([]);
  const ratingInFlightRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    let active = true;
    const subscription = ensureInitializedStorage()
      .then(() => {
        if (!active) return;
        return subscribeLiveQueryWhenVisible(
          async () => {
            const [lp, rev] = await Promise.all([
              db.lessonProgress.toArray(),
              db.reviewSchedules.toArray(),
            ]);
            return {
              notes: lp.filter((item) => item.bookmarked || item.noteMarkdown.trim().length > 0),
              reviews: rev.sort((a, b) => parseSm2DueMs(a.dueAt) - parseSm2DueMs(b.dueAt)),
            };
          },
          {
            next: (data) => {
              if (!active) return;
              setNotes(data.notes);
              setReviews(data.reviews);
            },
          },
        );
      })
      .catch(() => {});

    return () => {
      active = false;
      void subscription.then((sub) => sub?.unsubscribe());
    };
  }, []);

  const handleReviewScore = async (item: ReviewSchedule, quality: 1 | 4 | 5) => {
    if (ratingInFlightRef.current.has(item.id)) return;
    ratingInFlightRef.current.add(item.id);
    try {
      const updated = updateSm2ReviewSchedule(item, quality);
      await db.reviewSchedules.put(updated);
    } finally {
      ratingInFlightRef.current.delete(item.id);
    }
  };

  const nowDate = new Date();
  const sm2Backlog = prioritizeSm2Backlog(reviews, nowDate, SM2_BATCH_SIZE);
  const upcomingReviews = reviews.filter((r) => !isSm2ScheduleDue(r.dueAt, nowDate));

  const renderReviewCard = (rev: ReviewSchedule, isDue: boolean, isDeferred = false) => {
    const targetHref = resolveSm2ReviewItemHref(rev);
    const dueVnDate = getVietnamStudyDayKey(rev.dueAt);
    const recallPreview = resolveQuickRecallPreview(rev);

    return (
      <div
        key={rev.id}
        className="surface-subtle p-3.5 space-y-2 text-sm"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-0.5 min-w-0">
            <div className="font-medium flex flex-wrap items-center gap-2">
              <Link
                href={targetHref}
                className="no-underline hover:underline inline-flex items-center gap-1"
                style={{ color: 'var(--text-primary)' }}
              >
                <span>{rev.titleVi}</span>
                <ArrowUpRight size={13} strokeWidth={1.5} style={{ color: 'var(--accent)' }} aria-hidden="true" />
              </Link>
              {isDue && (
                <span
                  className="rounded px-1.5 py-0.5 text-[11px] font-semibold"
                  style={{
                    backgroundColor: isDeferred ? 'var(--warning-soft)' : 'var(--accent-soft)',
                    color: isDeferred ? 'var(--warning)' : 'var(--accent)',
                  }}
                >
                  {isDeferred ? 'Chờ đợt ôn sau' : 'Đợt ôn hôm nay'}
                </span>
              )}
            </div>
            <div className="text-xs font-mono tabular-nums flex flex-wrap items-center gap-x-2 gap-y-0.5" style={{ color: 'var(--text-muted)' }}>
              <span>
                Hạn ôn: {dueVnDate} · Interval: {rev.intervalDays} ngày · Ease: {rev.easeFactor}
                {rev.lapses > 0 ? ` · Lần quên: ${rev.lapses}` : ''}
              </span>
              <Link href={targetHref} className="underline" style={{ color: 'var(--accent)' }}>
                Mở nội dung gốc
              </Link>
            </div>
          </div>
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              className="btn-secondary text-xs"
              onClick={() => void handleReviewScore(rev, 1)}
            >
              Quên (1 ngày)
            </button>
            <button
              type="button"
              className="btn-primary text-xs"
              onClick={() => void handleReviewScore(rev, 4)}
            >
              Nhớ tốt
            </button>
            <button
              type="button"
              className="btn-secondary text-xs"
              onClick={() => void handleReviewScore(rev, 5)}
            >
              Rất chắc
            </button>
          </div>
        </div>

        {recallPreview && (
          <details className="text-xs" style={{ color: 'var(--text-secondary)' }}>
            <summary className="cursor-pointer select-none font-medium" style={{ color: 'var(--accent)' }}>
              Lật xem gợi nhớ / nghĩa gốc trước khi chấm điểm
            </summary>
            <div className="pt-1.5 leading-relaxed">
              <MarkdownLesson inline content={recallPreview} />
            </div>
          </details>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <header className="study-page-heading">
        <div>
          <h1>Ghi chú Cá nhân &amp; Hàng đợi Ôn tập SM-2</h1>
          <p>
            Quản lý các bài đã đánh dấu, sổ tay lỗi sai C++ → Python của riêng bạn và lịch ôn tập ngắt quãng SM-2 theo múi giờ học tập Việt Nam (phân lô tối đa {SM2_BATCH_SIZE} thẻ mỗi đợt ôn).
          </p>
        </div>
        <span className="font-mono text-xs tabular-nums" style={{ color: 'var(--text-muted)' }}>
          Đợt ôn hôm nay: {sm2Backlog.dueTodayBatch.length} thẻ · Tổng đến hạn: {sm2Backlog.totalOverdueCount} thẻ
          {sm2Backlog.deferredBacklog.length > 0
            ? ` (${sm2Backlog.deferredBacklog.length} thẻ chờ đợt sau)`
            : ''}
        </span>
      </header>

      {/* SM-2 Queue */}
      <section className="surface-card p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-semibold m-0 flex items-center gap-2">
            <RefreshCw size={16} strokeWidth={1.5} aria-hidden="true" style={{ color: 'var(--accent)' }} />
            <span>Hàng đợi Spaced Repetition ({reviews.length} mục)</span>
          </h2>
          {sm2Backlog.totalOverdueCount > 0 && (
            <span className="text-xs font-mono tabular-nums" style={{ color: 'var(--text-secondary)' }}>
              Đợt ôn hiện tại: {sm2Backlog.dueTodayBatch.length}/{sm2Backlog.totalOverdueCount} thẻ đến hạn
            </span>
          )}
        </div>

        {sm2Backlog.deferredBacklog.length > 0 && (
          <div
            role="status"
            className="rounded-md border p-3 text-xs leading-relaxed"
            style={{
              backgroundColor: 'var(--bg-subtle)',
              borderColor: 'var(--border-strong)',
              color: 'var(--text-secondary)',
            }}
          >
            <strong style={{ color: 'var(--text-primary)' }}>
              Phân lô chống quá tải SM-2:
            </strong>{' '}
            Bạn đang có <strong>{sm2Backlog.totalOverdueCount}</strong> thẻ đến hạn/quá hạn. Hệ thống ưu tiên đưa{' '}
            <strong>{sm2Backlog.dueTodayBatch.length}</strong> thẻ có nguy cơ quên cao và quá hạn lâu nhất vào{' '}
            <strong>đợt ôn hôm nay</strong>; còn <strong>{sm2Backlog.deferredBacklog.length}</strong> thẻ giữ nguyên mốc{' '}
            <code>dueAt</code> cho các đợt ôn kế tiếp.
          </div>
        )}

        {reviews.length === 0 ? (
          <p className="text-sm m-0 leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            Chưa có mục ôn tập nào. Khi bạn vượt qua bài kiểm tra hoặc lật thẻ từ vựng ở{' '}
            <Link href="/english" style={{ color: 'var(--accent)' }}>/english</Link>, hệ thống tự xếp lịch ôn tại đây.
          </p>
        ) : (
          <div className="space-y-4">
            {sm2Backlog.dueTodayBatch.length > 0 && (
              <div className="space-y-2.5">
                <h3 className="text-xs font-semibold m-0" style={{ color: 'var(--accent)' }}>
                  Đợt ôn đề xuất hôm nay ({sm2Backlog.dueTodayBatch.length} thẻ ưu tiên)
                </h3>
                {sm2Backlog.dueTodayBatch.map((rev) => renderReviewCard(rev, true, false))}
              </div>
            )}

            {sm2Backlog.deferredBacklog.length > 0 && (
              <details className="rounded-md border p-3" style={{ borderColor: 'var(--border-hairline)' }}>
                <summary className="cursor-pointer text-xs font-semibold select-none" style={{ color: 'var(--text-secondary)' }}>
                  Thẻ quá hạn chờ đợt ôn tiếp theo ({sm2Backlog.deferredBacklog.length} thẻ — bấm để mở xem)
                </summary>
                <div className="space-y-2.5 pt-3">
                  {sm2Backlog.deferredBacklog.map((rev) => renderReviewCard(rev, true, true))}
                </div>
              </details>
            )}

            {upcomingReviews.length > 0 && (
              <div className="space-y-2.5">
                {sm2Backlog.totalOverdueCount > 0 && (
                  <h3 className="text-xs font-semibold m-0" style={{ color: 'var(--text-muted)' }}>
                    Lịch hẹn ôn sắp tới ({upcomingReviews.length} thẻ chưa đến hạn)
                  </h3>
                )}
                {upcomingReviews.map((rev) => renderReviewCard(rev, false, false))}
              </div>
            )}
          </div>
        )}
      </section>

      {/* Bookmarks & Lesson Notes */}
      <section className="surface-card p-5 space-y-3">
        <h2 className="text-base font-semibold m-0 flex items-center gap-2">
          <Bookmark size={16} strokeWidth={1.5} aria-hidden="true" style={{ color: 'var(--accent)' }} />
          <span>Bài học đã đánh dấu &amp; Ghi chú ({notes.length})</span>
        </h2>
        {notes.length === 0 ? (
          <p className="text-sm m-0 leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            Bạn chưa đánh dấu bài hoặc lưu ghi chú nào. Mở bất kỳ bài học nào trong{' '}
            <Link href="/learn" style={{ color: 'var(--accent)' }}>/learn</Link> để ghi lại các điểm cần lưu ý.
          </p>
        ) : (
          <div className="space-y-3">
            {notes.map((n) => {
              const meta = getLessonNode(n.lessonId);
              return (
                <article key={n.lessonId} className="surface-subtle p-4 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Link
                      href={`/learn/${n.lessonId}`}
                      className="font-semibold text-sm no-underline hover:underline"
                      style={{ color: 'var(--accent)' }}
                    >
                      {meta?.titleVi ?? n.lessonId}
                    </Link>
                    <span className="text-xs font-mono" style={{ color: 'var(--text-muted)' }}>
                      {n.bookmarked ? 'Đã đánh dấu' : 'Có ghi chú'}
                    </span>
                  </div>
                  {n.noteMarkdown && (
                    <pre
                      className="rounded border p-2.5 text-xs font-mono whitespace-pre-wrap m-0"
                      style={{
                        backgroundColor: 'var(--bg-code)',
                        borderColor: 'var(--border-hairline)',
                        color: 'var(--text-primary)',
                      }}
                    >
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
