'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import type { GlossaryEntry, ReviewSchedule } from '@/types/domain';
import type { EnglishReadingSpec } from '@/lib/content/serverContent';
import { db, ensureInitializedStorage } from '@/lib/storage/db';
import { updateSm2ReviewSchedule } from '@/lib/assessments/mastery';
import { MarkdownLesson } from '@/components/MarkdownLesson';

export function EnglishHubClient({
  glossary,
  readings,
}: {
  glossary: GlossaryEntry[];
  readings: EnglishReadingSpec[];
}) {
  const [query, setQuery] = useState('');
  const [cardIndex, setCardIndex] = useState(0);
  const [showMeaning, setShowMeaning] = useState(false);
  const [schedules, setSchedules] = useState<Record<string, ReviewSchedule>>({});
  const [lastRatedMsg, setLastRatedMsg] = useState('');

  const [activeReadingIdx, setActiveReadingIdx] = useState(0);
  const [readingAnswers, setReadingAnswers] = useState<Record<string, number>>({});
  const [checkedQuestions, setCheckedQuestions] = useState<Record<string, boolean>>({});
  const [summaryText, setSummaryText] = useState('');

  useEffect(() => {
    let active = true;
    void ensureInitializedStorage().then(async () => {
      const list = await db.reviewSchedules.where('itemType').equals('VOCABULARY').toArray();
      if (!active) return;
      const map: Record<string, ReviewSchedule> = {};
      for (const s of list) map[s.itemId] = s;
      setSchedules(map);
    });
    return () => {
      active = false;
    };
  }, []);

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
    if (!activeCard || !activeSchedule) return;
    const updated = updateSm2ReviewSchedule(activeSchedule, quality);
    await db.reviewSchedules.put(updated);
    setSchedules((prev) => ({ ...prev, [activeCard.id]: updated }));
    setLastRatedMsg(
      `Đã cập nhật lịch ôn "${activeCard.wordEn}": hẹn lại sau ${updated.intervalDays} ngày.`,
    );
    setShowMeaning(false);
    setCardIndex((prev) => (prev + 1) % Math.max(1, vocabDeck.length));
  };

  const activeReading = readings[activeReadingIdx];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight m-0">
          Tiếng Anh Kỹ thuật (Track B) &amp; Từ điển Song ngữ C++ → AI ({glossary.length} thuật ngữ)
        </h1>
        <p className="text-sm mt-1 m-0" style={{ color: 'var(--text-secondary)' }}>
          Đọc hiểu tài liệu kỹ thuật/traceback thực tế theo tuần, tự tóm tắt theo rubric, ôn thẻ
          SM-2 và tra cứu đối chiếu từ điển.
        </p>
      </div>

      {/* Track B Weekly Technical English Readings */}
      {readings.length > 0 && activeReading && (
        <section className="surface-card p-5 space-y-4 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-3 min-w-0">
            <h2 className="text-base font-semibold m-0">
              Bài đọc Tiếng Anh Kỹ thuật theo Tuần ({readings.length} bài Track B)
            </h2>
            <select
              aria-label="Chọn bài đọc tiếng Anh Track B"
              value={activeReadingIdx}
              onChange={(e) => {
                setActiveReadingIdx(Number(e.target.value));
                setSummaryText('');
              }}
              className="w-full max-w-full min-w-0 sm:w-auto sm:max-w-md rounded-md border px-3 py-1.5 text-xs"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-strong)',
                color: 'var(--text-primary)',
              }}
            >
              {readings.map((r, idx) => {
                const optionLabel = /^Tuần\s+\d+/i.test(r.topicVi.trim())
                  ? r.topicVi
                  : `Tuần ${r.week}: ${r.topicVi}`;
                return (
                  <option key={r.id} value={idx}>
                    {optionLabel}
                  </option>
                );
              })}
            </select>
          </div>

          <div className="surface-subtle p-4 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs" style={{ color: 'var(--text-muted)' }}>
              <span>Chủ đề: {activeReading.topicVi}</span>
              <Link href={`/learn/${activeReading.lessonId}`} style={{ color: 'var(--accent)' }}>
                Mở bài học {activeReading.lessonId}
              </Link>
            </div>
            <MarkdownLesson content={activeReading.passageEn} />
          </div>

          {activeReading.vocabulary.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {activeReading.vocabulary.map((v, i) => (
                <div key={i} className="rounded border p-2.5 text-xs space-y-0.5" style={{ borderColor: 'var(--border-hairline)' }}>
                  <div className="font-semibold">
                    {v.wordEn} <span style={{ color: 'var(--text-muted)' }}>({v.pos})</span> —{' '}
                    <span style={{ color: 'var(--accent)' }}>{v.meaningVi}</span>
                  </div>
                  <div className="font-mono opacity-85">{v.exampleEn}</div>
                </div>
              ))}
            </div>
          )}

          {activeReading.comprehensionQuestions.length > 0 && (
            <div className="space-y-3 border-t pt-3" style={{ borderColor: 'var(--border-hairline)' }}>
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
                    <div className="space-y-1">
                      {cq.optionsVi.map((opt, oIdx) => (
                        <label
                          key={oIdx}
                          className="flex items-start gap-2 rounded border p-2 text-xs cursor-pointer"
                          style={{
                            borderColor:
                              picked === oIdx ? 'var(--accent)' : 'var(--border-hairline)',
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
                        className="rounded border p-2 text-xs"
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

          <div className="border-t pt-3 space-y-2" style={{ borderColor: 'var(--border-hairline)' }}>
            <h3 className="text-sm font-semibold m-0">Tóm tắt lại bằng tiếng Việt (tự kiểm tra)</h3>
            <p className="text-xs m-0" style={{ color: 'var(--text-secondary)' }}>
              <MarkdownLesson inline content={activeReading.summaryPromptVi} />
            </p>
            <textarea
              aria-label="Tóm tắt bài đọc bằng tiếng Việt"
              rows={2}
              value={summaryText}
              onChange={(e) => setSummaryText(e.target.value)}
              placeholder="Tự tóm tắt ý chính trong 2–3 câu tiếng Việt..."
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
            <span className="text-xs font-mono" style={{ color: 'var(--text-muted)' }}>
              {activeCard.pos} · Interval: {activeSchedule.intervalDays}d
            </span>
          </div>

          <div className="surface-subtle p-4 space-y-2">
            <div className="text-xl font-bold">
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
                className="pt-2 border-t text-sm space-y-1"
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
              onClick={() => setShowMeaning((v) => !v)}
            >
              {showMeaning ? 'Ẩn nghĩa' : 'Lật mặt xem nghĩa'}
            </button>
            <button type="button" className="btn-secondary text-xs" onClick={() => handleRateCard(1)}>
              Quên (1d)
            </button>
            <button type="button" className="btn-secondary text-xs" onClick={() => handleRateCard(3)}>
              Khó
            </button>
            <button type="button" className="btn-primary text-xs" onClick={() => handleRateCard(4)}>
              Nhớ tốt
            </button>
            <button type="button" className="btn-secondary text-xs" onClick={() => handleRateCard(5)}>
              Rất dễ
            </button>
          </div>

          {lastRatedMsg && (
            <div className="text-xs" style={{ color: 'var(--success)' }}>
              {lastRatedMsg}
            </div>
          )}
        </section>
      )}

      {/* Glossary search & table */}
      <section className="space-y-3">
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
            className="rounded-md border px-3 py-1.5 text-sm w-64"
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
                <h3 className="text-sm font-bold m-0">
                  <MarkdownLesson inline content={g.termEn} />
                </h3>
                <span className="text-xs font-mono" style={{ color: 'var(--text-muted)' }}>
                  {g.category}
                </span>
              </div>
              <div className="text-xs font-semibold" style={{ color: 'var(--accent)' }}>
                <MarkdownLesson inline content={g.termVi} />
              </div>
              <p className="text-xs m-0" style={{ color: 'var(--text-secondary)' }}>
                <MarkdownLesson inline content={g.definitionVi} />
              </p>
              {g.cppAnalogyVi && (
                <p className="text-xs m-0" style={{ color: 'var(--text-muted)' }}>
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
