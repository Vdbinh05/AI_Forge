'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import type { EnglishReadingSummaryEntry, GlossaryEntry, ReviewSchedule } from '@/types/domain';
import type { EnglishReadingSpec } from '@/lib/content/serverContent';
import { getLessonNode } from '@/lib/content/curriculum';
import {
  createDebouncedDraftSaver,
  db,
  ensureInitializedStorage,
  saveEnglishReadingSummary,
  subscribeLiveQueryWhenVisible,
  type DebouncedDraftSaverController,
} from '@/lib/storage/db';
import { updateSm2ReviewSchedule } from '@/lib/assessments/mastery';
import { MarkdownLesson } from '@/components/MarkdownLesson';

function cleanSelectOptionLabel(week: number, topicVi: string): string {
  const strippedLatex = topicVi
    .replace(/\\sqrt\{([^}]+)\}/g, '√$1')
    .replace(/\$/g, '')
    .trim();
  if (/^(?:Mở rộng\s+)?Tuần\s+\d+/i.test(strippedLatex)) {
    return strippedLatex;
  }
  return `Tuần ${week}: ${strippedLatex}`;
}

export function EnglishHubClient({
  glossary,
  readings,
  initialQuery = '',
}: {
  glossary: GlossaryEntry[];
  readings: EnglishReadingSpec[];
  initialQuery?: string;
}) {
  const [query, setQuery] = useState(() => {
    if (initialQuery) return initialQuery;
    if (typeof window !== 'undefined') {
      return new URLSearchParams(window.location.search).get('q') ?? '';
    }
    return '';
  });
  const [cardIndex, setCardIndex] = useState(0);
  const [showMeaning, setShowMeaning] = useState(false);
  const [schedules, setSchedules] = useState<Record<string, ReviewSchedule>>({});
  const [lastRatedMsg, setLastRatedMsg] = useState('');

  const [activeReadingIdx, setActiveReadingIdx] = useState(0);
  const [readingAnswers, setReadingAnswers] = useState<Record<string, number>>({});
  const [checkedQuestions, setCheckedQuestions] = useState<Record<string, boolean>>({});
  const [savedSummaries, setSavedSummaries] = useState<Record<string, EnglishReadingSummaryEntry>>(
    {},
  );
  const [draftSummaries, setDraftSummaries] = useState<Record<string, string>>({});
  const [summarySavedNoticeById, setSummarySavedNoticeById] = useState<Record<string, string>>({});

  const glossarySectionRef = useRef<HTMLElement>(null);
  const summarySaverRef = useRef<DebouncedDraftSaverController | null>(null);
  const summaryDirtyRef = useRef(false);
  const rateLockRef = useRef(false);

  const activeReading = readings[activeReadingIdx];
  const activeReadingId = activeReading?.id ?? '';
  const summaryText =
    activeReadingId in draftSummaries
      ? (draftSummaries[activeReadingId] ?? '')
      : (savedSummaries[activeReadingId]?.text ?? '');
  const summarySavedNotice = activeReadingId ? (summarySavedNoticeById[activeReadingId] ?? '') : '';

  // Scroll to glossary section when arriving from Global Search / SM-2 (?q=...)
  useEffect(() => {
    const resolvedQ =
      initialQuery ||
      (typeof window !== 'undefined'
        ? (new URLSearchParams(window.location.search).get('q') ?? '')
        : '');
    if (!resolvedQ) return;
    const frameId = requestAnimationFrame(() => {
      const prefersReduced =
        typeof window !== 'undefined' &&
        Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
      glossarySectionRef.current?.scrollIntoView({
        behavior: prefersReduced ? 'auto' : 'smooth',
        block: 'start',
      });
    });
    return () => cancelAnimationFrame(frameId);
  }, [initialQuery]);

  // Subscribe to vocabulary schedules + reading summaries
  useEffect(() => {
    let active = true;
    const subscription = ensureInitializedStorage()
      .then(() => {
        if (!active) return;
        return subscribeLiveQueryWhenVisible(
          async () => {
            const [list, profile] = await Promise.all([
              db.reviewSchedules.where('itemType').equals('VOCABULARY').toArray(),
              db.userProfile.get('learner-primary'),
            ]);
            return { list, summaries: profile?.englishReadingSummaries ?? {} };
          },
          {
            next: ({ list, summaries }) => {
              if (!active) return;
              const map: Record<string, ReviewSchedule> = {};
              for (const s of list) map[s.itemId] = s;
              setSchedules(map);
              setSavedSummaries(summaries);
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

  // Per-reading debounced autosaver (>= 800ms + dirty-check + flush on reading switch / hide / unmount)
  useEffect(() => {
    if (!activeReadingId) return;
    let active = true;
    summaryDirtyRef.current = false;
    const initialVal = savedSummaries[activeReadingId]?.text ?? '';

    const saver = createDebouncedDraftSaver({
      initialSavedValue: initialVal,
      debounceMs: 800,
      persist: async (nextVal) => {
        await saveEnglishReadingSummary(activeReadingId, nextVal);
        if (active) {
          summaryDirtyRef.current = false;
          setSummarySavedNoticeById((prev) => ({
            ...prev,
            [activeReadingId]: nextVal.trim() ? 'Đã lưu tự động vào bộ nhớ cục bộ.' : '',
          }));
        }
      },
    });
    summarySaverRef.current = saver;

    return () => {
      active = false;
      summarySaverRef.current = null;
      void saver.dispose().catch(() => undefined);
    };
    // Hydrate saver when switching reading; external updates sync below when not dirty
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeReadingId]);

  useEffect(() => {
    if (!activeReadingId || summaryDirtyRef.current) return;
    const remoteText = savedSummaries[activeReadingId]?.text ?? '';
    summarySaverRef.current?.markHydratedValue(remoteText);
  }, [activeReadingId, savedSummaries]);

  const vocabDeck = glossary.map((entry, idx) => ({
    id: `vocab-${entry.id}`,
    lessonId: `lesson-eng-${String((idx % 12) + 1).padStart(2, '0')}`,
    wordEn: entry.termEn,
    pos: entry.category,
    meaningVi: `${entry.termVi}: ${entry.definitionVi}`,
    contextSentenceEn: entry.exampleCode ?? entry.termEn,
    explanationVi: entry.cppAnalogyVi ?? entry.definitionVi,
  }));

  const filteredGlossary = glossary.filter((item) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      item.termEn.toLowerCase().includes(q) ||
      item.termVi.toLowerCase().includes(q) ||
      item.definitionVi.toLowerCase().includes(q)
    );
  });

  const activeCard = vocabDeck[cardIndex % Math.max(1, vocabDeck.length)];
  const activeSchedule = activeCard
    ? schedules[activeCard.id] ?? {
        id: `rev-${activeCard.id}`,
        itemId: activeCard.id,
        itemType: 'VOCABULARY' as const,
        titleVi: `${activeCard.wordEn} (${activeCard.meaningVi.slice(0, 40)}...)`,
        dueAt: new Date().toISOString(),
        intervalDays: 1,
        easeFactor: 2.5,
        repetitions: 0,
        lapses: 0,
        lastReviewedAt: null,
      }
    : null;

  const handleRateCard = async (quality: 1 | 3 | 4 | 5) => {
    if (!activeCard || !activeSchedule || rateLockRef.current) return;
    rateLockRef.current = true;
    try {
      const updated = updateSm2ReviewSchedule(activeSchedule, quality);
      await db.reviewSchedules.put(updated);
      setSchedules((prev) => ({ ...prev, [activeCard.id]: updated }));
      setLastRatedMsg(
        `Đã cập nhật lịch ôn "${activeCard.wordEn}": hẹn lại sau ${updated.intervalDays} ngày.`,
      );
      setShowMeaning(false);
      setCardIndex((prev) => (prev + 1) % Math.max(1, vocabDeck.length));
    } finally {
      rateLockRef.current = false;
    }
  };

  const linkedReadingLesson = activeReading ? getLessonNode(activeReading.lessonId) : undefined;
  const asksEnglishSummary = Boolean(
    activeReading && /tiếng anh|english/i.test(activeReading.summaryPromptVi),
  );

  return (
    <div className="space-y-6">
      <header className="study-page-heading">
        <div>
          <h1>
            Tiếng Anh Kỹ thuật (Track B) &amp; Từ điển Song ngữ C++ → AI ({glossary.length} thuật ngữ)
          </h1>
          <p>
            Đọc hiểu tài liệu kỹ thuật và traceback tiếng Anh thực tế theo tuần, tự tóm tắt theo rubric, ôn thẻ SM-2 và tra cứu đối chiếu.
          </p>
        </div>
      </header>

      {/* Track B Weekly Technical English Readings */}
      {readings.length > 0 && activeReading && (
        <section className="surface-card p-6 space-y-4 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-3 min-w-0">
            <h2 className="text-base font-semibold m-0">
              Bài đọc Tiếng Anh Kỹ thuật theo Tuần ({readings.length} bài Track B)
            </h2>
            <select
              aria-label="Chọn bài đọc tiếng Anh Track B"
              value={activeReadingIdx}
              onChange={(e) => {
                const nextIdx = Number(e.target.value);
                void summarySaverRef.current?.flushNow().catch(() => undefined);
                setDraftSummaries((prev) => {
                  if (!(activeReadingId in prev)) return prev;
                  const clone = { ...prev };
                  delete clone[activeReadingId];
                  return clone;
                });
                setActiveReadingIdx(nextIdx);
              }}
              className="w-full max-w-full min-w-0 sm:w-auto sm:max-w-lg rounded-md border px-3 py-1.5 text-xs"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-strong)',
                color: 'var(--text-primary)',
              }}
            >
              {readings.map((r, idx) => (
                <option key={r.id} value={idx}>
                  {cleanSelectOptionLabel(r.week, r.topicVi)}
                </option>
              ))}
            </select>
          </div>

          <div className="surface-subtle p-5 space-y-3">
            <div
              className="flex flex-wrap items-center justify-between gap-2 text-xs"
              style={{ color: 'var(--text-muted)' }}
            >
              <span>
                Chủ đề: <MarkdownLesson inline content={activeReading.topicVi} />
              </span>
              <Link href={`/learn/${activeReading.lessonId}`} style={{ color: 'var(--accent)' }}>
                Mở bài học: {linkedReadingLesson?.titleVi ?? activeReading.lessonId} →
              </Link>
            </div>
            <div lang="en">
              <MarkdownLesson content={activeReading.passageEn} />
            </div>
          </div>

          {activeReading.vocabulary.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {activeReading.vocabulary.map((v, i) => (
                <div
                  key={i}
                  className="rounded-md border p-3 text-xs space-y-1"
                  style={{ borderColor: 'var(--border-hairline)', backgroundColor: 'var(--bg-surface)' }}
                >
                  <div className="font-semibold">
                    <span lang="en">{v.wordEn}</span>{' '}
                    <span style={{ color: 'var(--text-muted)' }}>({v.pos})</span> —{' '}
                    <span style={{ color: 'var(--accent)' }}>{v.meaningVi}</span>
                  </div>
                  <div lang="en" className="font-mono opacity-85">
                    {v.exampleEn}
                  </div>
                </div>
              ))}
            </div>
          )}

          {activeReading.comprehensionQuestions.length > 0 && (
            <div className="space-y-3 border-t pt-4" style={{ borderColor: 'var(--border-hairline)' }}>
              <h3 className="text-sm font-semibold m-0">Câu hỏi đọc hiểu</h3>
              {activeReading.comprehensionQuestions.map((cq) => {
                const picked = readingAnswers[cq.id];
                const checked = checkedQuestions[cq.id];
                const isRight = picked === cq.correctIndex;
                return (
                  <div key={cq.id} className="space-y-2 text-sm">
                    <div className="font-medium">
                      <MarkdownLesson inline content={cq.questionVi} />
                    </div>
                    <div className="space-y-1.5">
                      {cq.optionsVi.map((opt, oIdx) => (
                        <label
                          key={oIdx}
                          className="flex items-start gap-2.5 rounded-md border p-2.5 text-xs cursor-pointer"
                          style={{
                            borderColor:
                              picked === oIdx ? 'var(--accent)' : 'var(--border-hairline)',
                            backgroundColor:
                              picked === oIdx ? 'var(--accent-soft)' : 'transparent',
                          }}
                        >
                          <input
                            type="radio"
                            name={`eng-${cq.id}`}
                            checked={picked === oIdx}
                            onChange={() => setReadingAnswers((p) => ({ ...p, [cq.id]: oIdx }))}
                            className="mt-0.5"
                          />
                          <MarkdownLesson inline content={opt} />
                        </label>
                      ))}
                    </div>
                    <button
                      type="button"
                      className="btn-secondary text-xs"
                      disabled={picked === undefined}
                      onClick={() => setCheckedQuestions((p) => ({ ...p, [cq.id]: true }))}
                    >
                      Kiểm tra hiểu bài
                    </button>
                    {checked && (
                      <div
                        className="rounded-md border p-2.5 text-xs"
                        style={{
                          borderColor: isRight ? 'var(--success)' : 'var(--danger)',
                          backgroundColor: isRight ? 'var(--success-soft)' : 'var(--danger-soft)',
                        }}
                      >
                        <strong>{isRight ? 'Chính xác!' : 'Chưa đúng.'}</strong>{' '}
                        <MarkdownLesson inline content={cq.explanationVi} />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          <div className="border-t pt-4 space-y-2" style={{ borderColor: 'var(--border-hairline)' }}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-semibold m-0">
                Tự tóm tắt bài đọc (lưu tự động &amp; đối chiếu tiêu chí)
              </h3>
              {summarySavedNotice && (
                <span role="status" className="text-xs" style={{ color: 'var(--success)' }}>
                  {summarySavedNotice}
                </span>
              )}
            </div>
            <p className="text-xs m-0" style={{ color: 'var(--text-secondary)' }}>
              <MarkdownLesson inline content={activeReading.summaryPromptVi} />
            </p>
            <textarea
              aria-label="Tự tóm tắt bài đọc"
              rows={3}
              value={summaryText}
              onChange={(e) => {
                const val = e.target.value;
                summaryDirtyRef.current = true;
                setSummarySavedNoticeById((prev) => ({ ...prev, [activeReadingId]: '' }));
                setDraftSummaries((prev) => ({ ...prev, [activeReadingId]: val }));
                summarySaverRef.current?.schedule(val);
              }}
              placeholder={
                asksEnglishSummary
                  ? 'Write your 3–4 sentence technical summary in English (or bilingual notes)...'
                  : 'Tự tóm tắt ý chính trong 2–3 câu theo đúng yêu cầu đề bài...'
              }
              className="w-full rounded-md border p-2.5 text-xs"
              style={{
                backgroundColor: 'var(--bg-code)',
                borderColor: 'var(--border-strong)',
                color: 'var(--text-primary)',
              }}
            />
            {Array.isArray(activeReading.summaryRubricVi) ? (
              <ul className="m-0 pl-5 text-xs" style={{ color: 'var(--text-muted)' }}>
                {activeReading.summaryRubricVi.map((rub, idx) => (
                  <li key={idx}>
                    Tiêu chí: <MarkdownLesson inline content={rub} />
                  </li>
                ))}
              </ul>
            ) : (
              <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                Tiêu chí: <MarkdownLesson inline content={activeReading.summaryRubricVi} />
              </div>
            )}
          </div>
        </section>
      )}

      {/* Flashcard SM-2 trainer */}
      {activeCard && activeSchedule && (
        <section className="surface-card p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-semibold m-0">
              Thẻ ôn tập SM-2 ({(cardIndex % vocabDeck.length) + 1}/{vocabDeck.length})
            </h2>
            <span className="text-xs font-mono tabular-nums" style={{ color: 'var(--text-muted)' }}>
              {activeCard.pos} · Chu kỳ hiện tại: {activeSchedule.intervalDays}d
            </span>
          </div>

          <div className="surface-subtle p-4 space-y-2">
            <div lang="en" className="text-xl font-semibold">
              <MarkdownLesson inline content={activeCard.wordEn} />
            </div>
            <pre
              className="text-xs font-mono m-0 overflow-x-auto"
              style={{ color: 'var(--text-muted)' }}
            >
              {activeCard.contextSentenceEn}
            </pre>
            {showMeaning && (
              <div
                className="pt-2.5 border-t text-sm space-y-1"
                style={{ borderColor: 'var(--border-hairline)' }}
              >
                <div className="font-medium">
                  <MarkdownLesson inline content={activeCard.meaningVi} />
                </div>
                <div className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                  Liên hệ C++: <MarkdownLesson inline content={activeCard.explanationVi} />
                </div>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              className="btn-secondary text-xs"
              aria-pressed={showMeaning}
              onClick={() => setShowMeaning((v) => !v)}
            >
              {showMeaning ? 'Ẩn nghĩa' : 'Lật mặt xem nghĩa'}
            </button>
            <button type="button" className="btn-secondary text-xs" onClick={() => void handleRateCard(1)}>
              Quên (1d)
            </button>
            <button type="button" className="btn-secondary text-xs" onClick={() => void handleRateCard(3)}>
              Khó
            </button>
            <button type="button" className="btn-primary text-xs" onClick={() => void handleRateCard(4)}>
              Nhớ tốt
            </button>
            <button type="button" className="btn-secondary text-xs" onClick={() => void handleRateCard(5)}>
              Rất dễ
            </button>
          </div>

          {lastRatedMsg && (
            <div role="status" className="text-xs font-medium" style={{ color: 'var(--success)' }}>
              {lastRatedMsg}
            </div>
          )}
        </section>
      )}

      {/* Glossary search & cards */}
      <section
        id="english-glossary-section"
        ref={glossarySectionRef}
        className="space-y-3"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-semibold m-0">
            Từ điển đối chiếu C++ → Python / AI ({filteredGlossary.length}/{glossary.length})
          </h2>
          <input
            type="search"
            aria-label="Tìm thuật ngữ"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Lọc thuật ngữ Anh hoặc Việt..."
            className="rounded-md border px-3 py-1.5 text-sm w-full sm:w-64"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-strong)',
              color: 'var(--text-primary)',
            }}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {filteredGlossary.map((g) => (
            <article key={g.id} className="surface-card p-4 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <h3 lang="en" className="text-sm font-semibold m-0">
                  <MarkdownLesson inline content={g.termEn} />
                </h3>
                <span className="text-xs font-mono" style={{ color: 'var(--text-muted)' }}>
                  {g.category}
                </span>
              </div>
              <div className="text-xs font-semibold" style={{ color: 'var(--accent)' }}>
                <MarkdownLesson inline content={g.termVi} />
              </div>
              <p className="text-xs m-0 leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                <MarkdownLesson inline content={g.definitionVi} />
              </p>
              {g.cppAnalogyVi && (
                <p className="text-xs m-0 leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                  <strong>C++:</strong> <MarkdownLesson inline content={g.cppAnalogyVi} />
                </p>
              )}
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
