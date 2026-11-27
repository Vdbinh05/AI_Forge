'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, Bookmark, CheckCircle2, Clock } from 'lucide-react';
import type { LessonProgress } from '@/types/domain';
import {
  GLOSSARY,
  getDetailedLesson,
  getExercisesForLesson,
  getLessonNode,
  getModuleById,
  getPhaseById,
  getSourcesForLesson,
} from '@/lib/content/curriculum';
import { applyReadingProgress } from '@/lib/assessments/mastery';
import { db, ensureInitializedStorage } from '@/lib/storage/db';
import { CodePlaygroundPanel } from '@/components/CodePlaygroundPanel';
import { ExerciseCard } from '@/components/ExerciseCard';
import { MarkdownLesson } from '@/components/MarkdownLesson';
import { RuntimeNotice } from '@/components/RuntimeNotice';

export default function LessonDetailPage() {
  const params = useParams<{ lessonId: string }>();
  const lessonId = params?.lessonId ?? '';
  const graphNode = getLessonNode(lessonId);
  const lesson = getDetailedLesson(lessonId);
  const exercises = getExercisesForLesson(lessonId);
  const linkedSources = getSourcesForLesson(lessonId);
  const phase = graphNode ? getPhaseById(graphNode.phaseId) : undefined;
  const mod = graphNode ? getModuleById(graphNode.moduleId) : undefined;

  const [progress, setProgress] = useState<LessonProgress | undefined>(undefined);
  const [noteText, setNoteText] = useState('');
  const [quizChoice, setQuizChoice] = useState<Record<string, number>>({});
  const [quizChecked, setQuizChecked] = useState<Record<string, boolean>>({});
  const [noteSavedMsg, setNoteSavedMsg] = useState('');

  const reloadProgress = async () => {
    const existing = await db.lessonProgress.get(lessonId);
    setProgress(existing);
    if (existing) {
      setNoteText(existing.noteMarkdown);
    }
  };

  useEffect(() => {
    if (!lessonId) return;
    void ensureInitializedStorage().then(async () => {
      const existing = await db.lessonProgress.get(lessonId);
      if (!existing && graphNode) {
        const initial = applyReadingProgress(undefined, lessonId, false);
        await db.lessonProgress.put(initial);
        setProgress(initial);
      } else {
        setProgress(existing);
        if (existing) setNoteText(existing.noteMarkdown);
      }
    });
  }, [lessonId, graphNode]);

  if (!graphNode) {
    return (
      <div className="space-y-4">
        <h1 className="text-xl font-bold">Không tìm thấy bài học: {lessonId}</h1>
        <Link href="/learn" className="btn-secondary no-underline">
          <ArrowLeft size={15} aria-hidden="true" />
          <span>Quay lại danh sách bài học</span>
        </Link>
      </div>
    );
  }

  const handleMarkRead = async () => {
    const existing = await db.lessonProgress.get(lessonId);
    const updated = applyReadingProgress(existing, lessonId, true);
    await db.lessonProgress.put(updated);
    setProgress(updated);
  };

  const handleToggleBookmark = async () => {
    const existing =
      (await db.lessonProgress.get(lessonId)) ?? applyReadingProgress(undefined, lessonId, false);
    const updated: LessonProgress = {
      ...existing,
      bookmarked: !existing.bookmarked,
      updatedAt: new Date().toISOString(),
    };
    await db.lessonProgress.put(updated);
    setProgress(updated);
  };

  const handleSaveNote = async () => {
    const existing =
      (await db.lessonProgress.get(lessonId)) ?? applyReadingProgress(undefined, lessonId, false);
    const updated: LessonProgress = {
      ...existing,
      noteMarkdown: noteText,
      updatedAt: new Date().toISOString(),
    };
    await db.lessonProgress.put(updated);
    setProgress(updated);
    setNoteSavedMsg('Đã lưu ghi chú.');
  };

  const glossaryMatches = lesson
    ? GLOSSARY.filter((g) => lesson.vocabularyKeys.includes(g.id))
    : [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <Link href="/learn" className="text-xs font-medium no-underline hover:underline" style={{ color: 'var(--accent)' }}>
            ← Kho bài học / {phase?.titleVi ?? graphNode.phaseId}
          </Link>
          <h1 className="text-2xl font-bold tracking-tight m-0">{graphNode.titleVi}</h1>
          <div className="text-xs flex flex-wrap items-center gap-3" style={{ color: 'var(--text-muted)' }}>
            <span className="font-mono">{graphNode.id}</span>
            <span>{mod?.titleVi ?? graphNode.moduleId}</span>
            <span className="inline-flex items-center gap-1 tabular-nums">
              <Clock size={12} aria-hidden="true" />
              {graphNode.estMinutes} phút
            </span>
            <span>
              Trạng thái: <strong>{progress?.masteryState ?? 'NOT_STARTED'}</strong>
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={handleToggleBookmark} className="btn-secondary text-xs">
            <Bookmark size={14} aria-hidden="true" />
            <span>{progress?.bookmarked ? 'Đã đánh dấu' : 'Đánh dấu bài'}</span>
          </button>
          <button type="button" onClick={handleMarkRead} className="btn-secondary text-xs">
            <CheckCircle2 size={14} aria-hidden="true" />
            <span>{progress?.completedReading ? 'Đã đọc (LEARNING)' : 'Đánh dấu đã đọc'}</span>
          </button>
        </div>
      </div>

      <RuntimeNotice runtime={graphNode.executionRuntime} />

      <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_280px] xl:items-start gap-6">
        <div className="space-y-6 min-w-0">

      {!lesson ? (
        <section className="surface-card p-5 space-y-4">
          <h2 className="text-base font-semibold m-0">Khung bài học trong lộ trình tổng thể</h2>
          <p className="text-sm m-0" style={{ color: 'var(--text-secondary)' }}>
            Bài học này thuộc bản đồ kiến thức chính thức (125 bài) và hiện đang ở trạng thái{' '}
            <strong>khung cấu trúc</strong> trong bản vertical slice hiện tại. Các bài có đầy đủ
            27 điểm + bài tập Pyodide trực tiếp hiện là: <code>lesson-p00-01</code>,{' '}
            <code>lesson-p01-01</code>, <code>lesson-p01-02</code>, và <code>lesson-p01-03</code>.
          </p>
          {graphNode.prerequisites.length > 0 && (
            <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
              Tiên quyết: {graphNode.prerequisites.join(', ')}
            </div>
          )}
        </section>
      ) : (
        <div className="space-y-6">
          {/* Objectives + Relevance + C++ Recall + Analogy */}
          <section className="surface-card p-5 space-y-4">
            <div>
              <h2 className="text-base font-semibold m-0 mb-2">Mục tiêu học tập</h2>
              <ul className="m-0 pl-5 space-y-1 text-sm" style={{ color: 'var(--text-secondary)' }}>
                {lesson.learningObjectivesVi.map((obj, idx) => (
                  <li key={idx}>{obj}</li>
                ))}
              </ul>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t" style={{ borderColor: 'var(--border-hairline)' }}>
              <div>
                <h3 className="text-sm font-semibold m-0 mb-1">Vì sao bài này quan trọng?</h3>
                <p className="text-sm m-0" style={{ color: 'var(--text-secondary)' }}>
                  {lesson.whyItMattersVi}
                </p>
              </div>
              <div>
                <h3 className="text-sm font-semibold m-0 mb-1">Liên hệ phỏng vấn & nghề nghiệp</h3>
                <p className="text-sm m-0" style={{ color: 'var(--text-secondary)' }}>
                  {lesson.careerRelevanceVi}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t" style={{ borderColor: 'var(--border-hairline)' }}>
              <div>
                <h3 className="text-sm font-semibold m-0 mb-1">Nhắc lại nhanh từ C++</h3>
                <p className="text-sm m-0" style={{ color: 'var(--text-secondary)' }}>
                  {lesson.quickRecallVi}
                </p>
              </div>
              <div>
                <h3 className="text-sm font-semibold m-0 mb-1">Ví dụ trực quan đời thường</h3>
                <p className="text-sm m-0" style={{ color: 'var(--text-secondary)' }}>
                  {lesson.everydayAnalogyVi}
                </p>
              </div>
            </div>

            <div className="surface-subtle p-3.5 text-sm">
              <MarkdownLesson content={lesson.technicalDefinitionVi} />
            </div>
          </section>

          {/* Step-by-step explanation & Worked Example */}
          <section className="surface-card p-5 space-y-4">
            <h2 className="text-base font-semibold m-0">Giải thích chi tiết từng bước</h2>
            <MarkdownLesson content={lesson.stepByStepExplanationMarkdownVi} />

            <div className="border-t pt-4" style={{ borderColor: 'var(--border-hairline)' }}>
              <h3 className="text-sm font-semibold m-0 mb-2">Ví dụ minh họa từng bước (Trace)</h3>
              <MarkdownLesson content={lesson.workedExampleMarkdownVi} />
            </div>
          </section>

          {/* Interactive Code Example */}
          <CodePlaygroundPanel
            key={`example-${lesson.id}`}
            titleVi={lesson.runnableCodeExample.titleVi}
            initialCode={lesson.runnableCodeExample.code}
            initialStdin={lesson.id === 'lesson-p01-02' ? '5\n0.001' : ''}
            executionRuntime={lesson.executionRuntime}
            requiredPackages={lesson.requiredPackages}
          />

          <section className="surface-card p-5 space-y-3">
            <h3 className="text-sm font-semibold m-0">Giải thích từng dòng ví dụ</h3>
            <ul className="m-0 pl-5 space-y-1 text-sm" style={{ color: 'var(--text-secondary)' }}>
              {lesson.runnableCodeExample.lineExplanationsVi.map((exp, idx) => (
                <li key={idx}>{exp}</li>
              ))}
            </ul>
          </section>

          {/* Misconceptions, Common Errors & Debugging */}
          <section className="surface-card p-5 grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <h2 className="text-base font-semibold m-0 mb-2">Ngộ nhận phổ biến từ C++</h2>
              <ul className="m-0 pl-5 space-y-1 text-sm" style={{ color: 'var(--text-secondary)' }}>
                {lesson.commonMisconceptionsVi.map((m, idx) => (
                  <li key={idx}>{m}</li>
                ))}
              </ul>
            </div>
            <div>
              <h2 className="text-base font-semibold m-0 mb-2">Lỗi thường gặp & Cách tự debug</h2>
              <ul className="m-0 pl-5 space-y-1 text-sm" style={{ color: 'var(--text-secondary)' }}>
                {lesson.commonErrorsVi.map((err, idx) => (
                  <li key={idx}>{err}</li>
                ))}
              </ul>
              <p className="text-xs mt-2 m-0" style={{ color: 'var(--text-muted)' }}>
                <strong>Kỹ thuật kiểm tra:</strong> {lesson.debuggingInstructionsVi}
              </p>
            </div>
          </section>

          {/* Practice Exercises */}
          <section className="space-y-4">
            <div>
              <h2 className="text-lg font-bold m-0">
                Thực hành L1–L5 để nâng trạng thái sang PRACTICED / MASTERED
              </h2>
              <p className="text-xs mt-1 m-0" style={{ color: 'var(--text-muted)' }}>
                Quy tắc Mastery: {lesson.masteryGateRuleVi} (Đọc bài không tự động tính đạt Mastery).
              </p>
            </div>
            {exercises.map((ex) => (
              <ExerciseCard key={ex.id} exercise={ex} onSolvedChange={reloadProgress} />
            ))}
          </section>

          {/* Quick Quiz Check */}
          {lesson.quizChecks.length > 0 && (
            <section className="surface-card p-5 space-y-4">
              <h2 className="text-base font-semibold m-0">Kiểm tra hiểu nhanh</h2>
              {lesson.quizChecks.map((qc) => {
                const picked = quizChoice[qc.id];
                const checked = quizChecked[qc.id];
                const correct = picked === qc.correctIndex;
                return (
                  <div key={qc.id} className="space-y-2.5">
                    <div className="text-sm font-medium">{qc.questionVi}</div>
                    <div className="space-y-1.5">
                      {qc.optionsVi.map((opt, idx) => (
                        <label
                          key={idx}
                          className="flex items-start gap-2 rounded border p-2 text-sm cursor-pointer"
                          style={{
                            borderColor:
                              picked === idx ? 'var(--accent)' : 'var(--border-hairline)',
                          }}
                        >
                          <input
                            type="radio"
                            name={qc.id}
                            checked={picked === idx}
                            onChange={() => setQuizChoice((p) => ({ ...p, [qc.id]: idx }))}
                            className="mt-1"
                          />
                          <span>{opt}</span>
                        </label>
                      ))}
                    </div>
                    <button
                      type="button"
                      className="btn-secondary text-xs"
                      disabled={picked === undefined}
                      onClick={() => setQuizChecked((p) => ({ ...p, [qc.id]: true }))}
                    >
                      Kiểm tra đáp án
                    </button>
                    {checked && (
                      <div
                        className="rounded border p-2.5 text-xs"
                        style={{
                          borderColor: correct ? 'var(--success)' : 'var(--danger)',
                          backgroundColor: correct ? 'var(--success-soft)' : 'var(--danger-soft)',
                        }}
                      >
                        <strong>{correct ? 'Chính xác!' : 'Chưa đúng.'}</strong> {qc.explanationVi}
                      </div>
                    )}
                  </div>
                );
              })}
            </section>
          )}

          {/* Glossary + Review + Notes */}
          <section className="surface-card p-5 space-y-4">
            <h2 className="text-base font-semibold m-0">Thuật ngữ & Ôn tập bài này</h2>
            {glossaryMatches.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {glossaryMatches.map((g) => (
                  <div key={g.id} className="surface-subtle p-3 text-xs space-y-1">
                    <div className="font-semibold">
                      {g.termEn} — {g.termVi}
                    </div>
                    <div style={{ color: 'var(--text-secondary)' }}>{g.definitionVi}</div>
                  </div>
                ))}
              </div>
            )}
            <div className="text-xs" style={{ color: 'var(--text-secondary)' }}>
              <strong>Gợi ý ôn tập chủ động:</strong> {lesson.recommendedReviewActivityVi}
            </div>
          </section>
        </div>
      )}

      {/* Linked Official Sources */}
      {linkedSources.length > 0 && (
        <section className="surface-card p-5 space-y-2">
          <h2 className="text-base font-semibold m-0">Tài liệu tham khảo chính thức</h2>
          <ul className="m-0 pl-5 space-y-1 text-sm">
            {linkedSources.map((src) => (
              <li key={src.id}>
                <a
                  href={src.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ color: 'var(--accent)', textDecoration: 'underline' }}
                >
                  {src.title}
                </a>{' '}
                <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  ({src.org} · ~{src.estMinutes}p)
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Personal Note Editor */}
      <section className="surface-card p-5 space-y-3">
        <h2 className="text-base font-semibold m-0">Ghi chú cá nhân cho bài học</h2>
        <textarea
          aria-label="Ghi chú cá nhân cho bài học"
          value={noteText}
          onChange={(e) => {
            setNoteText(e.target.value);
            setNoteSavedMsg('');
          }}
          rows={4}
          placeholder="Ghi lại lỗi bạn từng gặp hoặc khác biệt C++ -> Python bạn cần nhớ..."
          className="w-full rounded-md border p-3 text-sm"
          style={{
            backgroundColor: 'var(--bg-code)',
            borderColor: 'var(--border-strong)',
            color: 'var(--text-primary)',
          }}
        />
        <div className="flex items-center gap-3">
          <button type="button" onClick={handleSaveNote} className="btn-secondary text-xs">
            Lưu ghi chú vào IndexedDB
          </button>
          {noteSavedMsg && (
            <span className="text-xs" style={{ color: 'var(--success)' }}>
              {noteSavedMsg}
            </span>
          )}
        </div>
      </section>
        </div>

        {/* Pane 3: Sticky Right Inspector (Glossary Tooltips + Progress + Quick Links) */}
        <aside
          aria-label="Trợ lý tra cứu bài học"
          className="surface-card p-4 space-y-4 xl:sticky xl:top-16"
        >
          <div>
            <h2 className="text-sm font-semibold m-0">Trạng thái & Mastery</h2>
            <p className="text-xs mt-1 m-0" style={{ color: 'var(--text-secondary)' }}>
              Hiện tại: <strong>{progress?.masteryState ?? 'NOT_STARTED'}</strong> · Bài tập đạt:{' '}
              <span className="tabular-nums">
                {progress?.independentSolveExerciseIds.length ?? 0}/{exercises.length}
              </span>
            </p>
          </div>

          {glossaryMatches.length > 0 && (
            <div className="border-t pt-3 space-y-2" style={{ borderColor: 'var(--border-hairline)' }}>
              <h3 className="text-xs font-semibold m-0" style={{ color: 'var(--text-muted)' }}>
                Giải nghĩa thuật ngữ nhanh (bấm để xem C++)
              </h3>
              <div className="space-y-1.5">
                {glossaryMatches.map((g) => (
                  <details
                    key={`aside-${g.id}`}
                    className="rounded border px-2.5 py-1.5 text-xs"
                    style={{ borderColor: 'var(--border-hairline)', backgroundColor: 'var(--bg-subtle)' }}
                  >
                    <summary className="cursor-pointer font-medium">
                      {g.termEn} — {g.termVi}
                    </summary>
                    <div className="mt-1.5 space-y-1" style={{ color: 'var(--text-secondary)' }}>
                      <div>{g.definitionVi}</div>
                      {g.cppAnalogyVi && (
                        <div style={{ color: 'var(--text-muted)' }}>C++: {g.cppAnalogyVi}</div>
                      )}
                    </div>
                  </details>
                ))}
              </div>
            </div>
          )}

          <div className="border-t pt-3 space-y-2 text-xs" style={{ borderColor: 'var(--border-hairline)' }}>
            <h3 className="text-xs font-semibold m-0" style={{ color: 'var(--text-muted)' }}>
              Lối tắt tiếp theo
            </h3>
            <div className="flex flex-col gap-1.5">
              <Link href="/practice" style={{ color: 'var(--accent)' }}>
                Kho bài tập L1–L5
              </Link>
              <Link href="/assessments/assess-p01-mastery" style={{ color: 'var(--accent)' }}>
                Cổng Mastery Phase 1 (Exam Mode)
              </Link>
              <Link href="/notes" style={{ color: 'var(--accent)' }}>
                Sổ ghi chú & Ôn tập SM-2
              </Link>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
