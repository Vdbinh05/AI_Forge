'use client';

import { useEffect, useState } from 'react';
import { GLOSSARY, VOCABULARY_DECK } from '@/lib/content/curriculum';
import { db, ensureInitializedStorage } from '@/lib/storage/db';
import { updateSm2ReviewSchedule } from '@/lib/assessments/mastery';
import type { ReviewSchedule } from '@/types/domain';

export default function EnglishGlossaryPage() {
  const [query, setQuery] = useState('');
  const [cardIndex, setCardIndex] = useState(0);
  const [showMeaning, setShowMeaning] = useState(false);
  const [schedules, setSchedules] = useState<Record<string, ReviewSchedule>>({});
  const [lastRatedMsg, setLastRatedMsg] = useState('');

  useEffect(() => {
    void ensureInitializedStorage().then(async () => {
      const list = await db.reviewSchedules.where('itemType').equals('VOCABULARY').toArray();
      const map: Record<string, ReviewSchedule> = {};
      for (const s of list) map[s.itemId] = s;
      setSchedules(map);
    });
  }, []);

  const filteredGlossary = GLOSSARY.filter((item) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      item.termEn.toLowerCase().includes(q) ||
      item.termVi.toLowerCase().includes(q) ||
      item.definitionVi.toLowerCase().includes(q)
    );
  });

  const activeCard = VOCABULARY_DECK[cardIndex % VOCABULARY_DECK.length];
  if (!activeCard) return null;
  const activeSchedule = schedules[activeCard.id] ?? {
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
  };

  const handleRateCard = async (quality: 1 | 3 | 4 | 5) => {
    const updated = updateSm2ReviewSchedule(activeSchedule, quality);
    await db.reviewSchedules.put(updated);
    setSchedules((prev) => ({ ...prev, [activeCard.id]: updated }));
    setLastRatedMsg(
      `Đã cập nhật lịch ôn "${activeCard.wordEn}": hẹn lại sau ${updated.intervalDays} ngày.`,
    );
    setShowMeaning(false);
    setCardIndex((prev) => (prev + 1) % VOCABULARY_DECK.length);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight m-0">
          Tiếng Anh Kỹ thuật & Từ điển Song ngữ C++ → AI ({GLOSSARY.length} thuật ngữ)
        </h1>
        <p className="text-sm mt-1 m-0" style={{ color: 'var(--text-secondary)' }}>
          Ôn thẻ từ vựng Track B bằng thuật toán SM-2 và tra nhanh đối chiếu khái niệm giữa C++,
          Python và Deep Learning.
        </p>
      </div>

      {/* Flashcard SM-2 trainer */}
      <section className="surface-card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-semibold m-0">
            Thẻ ôn tập SM-2 ({(cardIndex % VOCABULARY_DECK.length) + 1}/{VOCABULARY_DECK.length})
          </h2>
          <span className="text-xs font-mono" style={{ color: 'var(--text-muted)' }}>
            {activeCard.pos} · Interval: {activeSchedule.intervalDays}d
          </span>
        </div>

        <div className="surface-subtle p-4 space-y-2">
          <div className="text-xl font-bold">{activeCard.wordEn}</div>
          <pre className="text-xs font-mono m-0 overflow-x-auto" style={{ color: 'var(--text-muted)' }}>
            {activeCard.contextSentenceEn}
          </pre>
          {showMeaning && (
            <div className="pt-2 border-t text-sm space-y-1" style={{ borderColor: 'var(--border-hairline)' }}>
              <div className="font-medium">{activeCard.meaningVi}</div>
              <div className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                Liên hệ C++: {activeCard.explanationVi}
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

      {/* Glossary search & table */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-semibold m-0">Từ điển đối chiếu C++ → Python / AI</h2>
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
                <h3 className="text-sm font-bold m-0">{g.termEn}</h3>
                <span className="text-xs font-mono" style={{ color: 'var(--text-muted)' }}>
                  {g.category}
                </span>
              </div>
              <div className="text-xs font-semibold" style={{ color: 'var(--accent)' }}>
                {g.termVi}
              </div>
              <p className="text-xs m-0" style={{ color: 'var(--text-secondary)' }}>
                {g.definitionVi}
              </p>
              {g.cppAnalogyVi && (
                <p className="text-xs m-0" style={{ color: 'var(--text-muted)' }}>
                  <strong>C++:</strong> {g.cppAnalogyVi}
                </p>
              )}
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
