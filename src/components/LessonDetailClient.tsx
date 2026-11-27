'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Bookmark, CheckCircle2, Clock } from 'lucide-react';
import type { Exercise, GlossaryEntry, Lesson, LessonProgress } from '@/types/domain';
import {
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
import { safeExternalUrl } from '@/lib/security/urls';

export function LessonDetailClient({
  lessonId,
  lesson,
  exercises,
  glossaryMatches,
}: {
  lessonId: string;
  lesson: Lesson | null;
  exercises: Exercise[];
  glossaryMatches: GlossaryEntry[];
}) {
  const graphNode = getLessonNode(lessonId);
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
    let active = true;
    if (!lessonId) return;
    void ensureInitializedStorage().then(async () => {
      const existing = await db.lessonProgress.get(lessonId);
      if (!active) return;
      if (!existing && graphNode) {
        const initial = applyReadingProgress(undefined, lessonId, false);
        await db.lessonProgress.put(initial);
        if (active) setProgress(initial);
      } else {
        setProgress(existing);
        if (existing) setNoteText(existing.noteMarkdown);
      }
    });
    return () => {
      active = false;
    };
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

  const exerciseIds = exercises.map((ex) => ex.id);
  const phaseGateMatch = lessonId.match(/^lesson-p(\d{2})-/);
  const nextGateHref =
    phaseGateMatch && phaseGateMatch[1] && phaseGateMatch[1] !== '00'
      ? `/assessments/assess-p${phaseGateMatch[1]}-mastery`
      : lessonId.startsWith('lesson-dsa-')
        ? '/assessments/assess-dsa-mastery'
        : lessonId.startsWith('lesson-eng-')
          ? '/assessments/assess-eng-mastery'
          : '/assessments/assess-p01-mastery';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <Link
            href="/learn"
            className="text-xs font-medium no-underline hover:underline"
            style={{ color: 'var(--accent)' }}
          >
            ← Kho bài học / {phase?.titleVi ?? graphNode.phaseId}
          </Link>
          <h1 className="text-2xl font-bold tracking-tight m-0">{graphNode.titleVi}</h1>
          <div
            className="text-xs flex flex-wrap items-center gap-3"
            style={{ color: 'var(--text-muted)' }}
          >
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
          {lesson && (
            <div className="pt-1">
              <span
                className="inline-flex items-center rounded border px-2 py-0.5 text-[11px]"
                style={{
                  backgroundColor: 'var(--bg-subtle)',
                  borderColor: 'var(--border-hairline)',
                  color: 'var(--text-secondary)',
                }}
              >
                {lesson.translationStatus === 'HUMAN_REVIEWED'
                  ? 'Nguồn gốc nội dung: Đã được chuyên gia con người duyệt (HUMAN_REVIEWED)'
                  : lesson.translationStatus === 'ORIGINAL_ENGLISH'
                    ? 'Nguồn gốc nội dung: Nguyên bản tiếng Anh (ORIGINAL_ENGLISH)'
                    : lesson.translationStatus === 'MACHINE_TRANSLATED'
                      ? 'Nguồn gốc nội dung: Dịch tự động — chưa có chuyên gia con người duyệt (0 HUMAN_REVIEWED)'
                      : `Nguồn gốc nội dung: AI biên soạn / AI kiểm tra kỹ thuật (${lesson.translationStatus}) — chưa có chuyên gia con người duyệt (0 HUMAN_REVIEWED)`}
              </span>
            </div>
          )}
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
                Bài học này nằm trong bản đồ 125 bài học và đang chờ biên soạn tệp JSON 27 điểm.
              </p>
              {graphNode.prerequisites.length > 0 && (
                <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  Tiên quyết: {graphNode.prerequisites.join(', ')}
                </div>
              )}
            </section>
          ) : (
            <div className="space-y-6">
              <section className="surface-card p-5 space-y-4">
                <div>
                  <h2 className="text-base font-semibold m-0 mb-2">Mục tiêu học tập</h2>
                  <ul
                    className="m-0 pl-5 space-y-1 text-sm"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    {lesson.learningObjectivesVi.map((obj, idx) => (
                      <li key={idx}>
                        <MarkdownLesson inline content={obj} />
                      </li>
                    ))}
                  </ul>
                </div>

                <div
                  className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t"
                  style={{ borderColor: 'var(--border-hairline)' }}
                >
                  <div>
                    <h3 className="text-sm font-semibold m-0 mb-1">Vì sao bài này quan trọng?</h3>
                    <p className="text-sm m-0" style={{ color: 'var(--text-secondary)' }}>
                      <MarkdownLesson inline content={lesson.whyItMattersVi} />
                    </p>
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold m-0 mb-1">Liên hệ phỏng vấn &amp; nghề nghiệp</h3>
                    <p className="text-sm m-0" style={{ color: 'var(--text-secondary)' }}>
                      <MarkdownLesson inline content={lesson.careerRelevanceVi} />
                    </p>
                  </div>
                </div>

                <div
                  className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t"
                  style={{ borderColor: 'var(--border-hairline)' }}
                >
                  <div>
                    <h3 className="text-sm font-semibold m-0 mb-1">Nhắc lại nhanh từ C++</h3>
                    <p className="text-sm m-0" style={{ color: 'var(--text-secondary)' }}>
                      <MarkdownLesson inline content={lesson.quickRecallVi} />
                    </p>
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold m-0 mb-1">Ví dụ trực quan đời thường</h3>
                    <p className="text-sm m-0" style={{ color: 'var(--text-secondary)' }}>
                      <MarkdownLesson inline content={lesson.everydayAnalogyVi} />
                    </p>
                  </div>
                </div>

                <div className="surface-subtle p-3.5 text-sm">
                  <MarkdownLesson content={lesson.technicalDefinitionVi} />
                </div>
              </section>

              <section className="surface-card p-5 space-y-4">
                <h2 className="text-base font-semibold m-0">Giải thích chi tiết từng bước</h2>
                <MarkdownLesson content={lesson.stepByStepExplanationMarkdownVi} />

                <div
                  className="border-t pt-4"
                  style={{ borderColor: 'var(--border-hairline)' }}
                >
                  <h3 className="text-sm font-semibold m-0 mb-2">
                    Ví dụ minh họa từng bước (Trace)
                  </h3>
                  <MarkdownLesson content={lesson.workedExampleMarkdownVi} />
                </div>
              </section>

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
                <ul
                  className="m-0 pl-5 space-y-1 text-sm"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  {lesson.runnableCodeExample.lineExplanationsVi.map((exp, idx) => (
                    <li key={idx}>
                      <MarkdownLesson inline content={exp} />
                    </li>
                  ))}
                </ul>
              </section>

              <section className="surface-card p-5 grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <h2 className="text-base font-semibold m-0 mb-2">Ngộ nhận phổ biến từ C++</h2>
                  <ul
                    className="m-0 pl-5 space-y-1 text-sm"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    {lesson.commonMisconceptionsVi.map((m, idx) => (
                      <li key={idx}>
                        <MarkdownLesson inline content={m} />
                      </li>
                    ))}
                  </ul>
                </div>
                <div>
                  <h2 className="text-base font-semibold m-0 mb-2">
                    Lỗi thường gặp &amp; Cách tự debug
                  </h2>
                  <ul
                    className="m-0 pl-5 space-y-1 text-sm"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    {lesson.commonErrorsVi.map((err, idx) => (
                      <li key={idx}>
                        <MarkdownLesson inline content={err} />
                      </li>
                    ))}
                  </ul>
                  <p className="text-xs mt-2 m-0" style={{ color: 'var(--text-muted)' }}>
                    <strong>Kỹ thuật kiểm tra:</strong>{' '}
                    <MarkdownLesson inline content={lesson.debuggingInstructionsVi} />
                  </p>
                </div>
              </section>

              <section className="space-y-4">
                <div>
                  <h2 className="text-lg font-bold m-0">
                    Thực hành L1–L5 để nâng trạng thái sang PRACTICED / MASTERED
                  </h2>
                  <p className="text-xs mt-1 m-0" style={{ color: 'var(--text-muted)' }}>
                    Quy tắc Mastery: <MarkdownLesson inline content={lesson.masteryGateRuleVi} />{' '}
                    (Đọc bài không tự động tính đạt Mastery).
                  </p>
                </div>
                {exercises.map((ex) => (
                  <ExerciseCard
                    key={ex.id}
                    exercise={ex}
                    lessonExerciseIds={exerciseIds}
                    onSolvedChange={reloadProgress}
                  />
                ))}
              </section>

              {lesson.quizChecks.length > 0 && (
                <section className="surface-card p-5 space-y-4">
                  <h2 className="text-base font-semibold m-0">Kiểm tra hiểu nhanh</h2>
                  {lesson.quizChecks.map((qc) => {
                    const picked = quizChoice[qc.id];
                    const checked = quizChecked[qc.id];
                    const correct = picked === qc.correctIndex;
                    return (
                      <div key={qc.id} className="space-y-2.5">
                        <div className="text-sm font-medium">
                          <MarkdownLesson inline content={qc.questionVi} />
                        </div>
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
                              <MarkdownLesson inline content={opt} />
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
                              backgroundColor: correct
                                ? 'var(--success-soft)'
                                : 'var(--danger-soft)',
                            }}
                          >
                            <strong>{correct ? 'Chính xác!' : 'Chưa đúng.'}</strong>{' '}
                            <MarkdownLesson inline content={qc.explanationVi} />
                          </div>
                        )}
                      </div>
                    );
                  })}
                </section>
              )}

              <section className="surface-card p-5 space-y-4">
                <h2 className="text-base font-semibold m-0">Thuật ngữ &amp; Ôn tập bài này</h2>
                {glossaryMatches.length > 0 && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {glossaryMatches.map((g) => (
                      <div key={g.id} className="surface-subtle p-3 text-xs space-y-1">
                        <div className="font-semibold">
                          <MarkdownLesson inline content={`${g.termEn} — ${g.termVi}`} />
                        </div>
                        <div style={{ color: 'var(--text-secondary)' }}>
                          <MarkdownLesson inline content={g.definitionVi} />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
                <div className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                  <strong>Gợi ý ôn tập chủ động:</strong>{' '}
                  <MarkdownLesson inline content={lesson.recommendedReviewActivityVi} />
                </div>
              </section>
            </div>
          )}

          {linkedSources.length > 0 && (
            <section className="surface-card p-5 space-y-2">
              <h2 className="text-base font-semibold m-0">Tài liệu tham khảo chính thức</h2>
              <ul className="m-0 pl-5 space-y-1 text-sm">
                {linkedSources.map((src) => (
                  <li key={src.id}>
                    {(() => {
                      const safeHref = safeExternalUrl(src.url);
                      if (!safeHref) return <span>{src.title}</span>;
                      return (
                        <a
                          href={safeHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{ color: 'var(--accent)', textDecoration: 'underline' }}
                        >
                          {src.title}
                        </a>
                      );
                    })()}{' '}
                    <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                      ({src.org} · ~{src.estMinutes}p)
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}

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

        <aside
          aria-label="Trợ lý tra cứu bài học"
          className="surface-card p-4 space-y-4 xl:sticky xl:top-16"
        >
          <div>
            <h2 className="text-sm font-semibold m-0">Trạng thái &amp; Mastery</h2>
            <p className="text-xs mt-1 m-0" style={{ color: 'var(--text-secondary)' }}>
              Hiện tại: <strong>{progress?.masteryState ?? 'NOT_STARTED'}</strong> · Bài tập đạt:{' '}
              <span className="tabular-nums">
                {progress?.independentSolveExerciseIds.length ?? 0}/{exercises.length}
              </span>
            </p>
          </div>

          {glossaryMatches.length > 0 && (
            <div
              className="border-t pt-3 space-y-2"
              style={{ borderColor: 'var(--border-hairline)' }}
            >
              <h3 className="text-xs font-semibold m-0" style={{ color: 'var(--text-muted)' }}>
                Giải nghĩa thuật ngữ nhanh (bấm để xem C++)
              </h3>
              <div className="space-y-1.5">
                {glossaryMatches.map((g) => (
                  <details
                    key={`aside-${g.id}`}
                    className="rounded border px-2.5 py-1.5 text-xs"
                    style={{
                      borderColor: 'var(--border-hairline)',
                      backgroundColor: 'var(--bg-subtle)',
                    }}
                  >
                    <summary className="cursor-pointer font-medium">
                      <MarkdownLesson inline content={`${g.termEn} — ${g.termVi}`} />
                    </summary>
                    <div className="mt-1.5 space-y-1" style={{ color: 'var(--text-secondary)' }}>
                      <div>
                        <MarkdownLesson inline content={g.definitionVi} />
                      </div>
                      {g.cppAnalogyVi && (
                        <div style={{ color: 'var(--text-muted)' }}>
                          C++: <MarkdownLesson inline content={g.cppAnalogyVi} />
                        </div>
                      )}
                    </div>
                  </details>
                ))}
              </div>
            </div>
          )}

          <div
            className="border-t pt-3 space-y-2 text-xs"
            style={{ borderColor: 'var(--border-hairline)' }}
          >
            <h3 className="text-xs font-semibold m-0" style={{ color: 'var(--text-muted)' }}>
              Lối tắt tiếp theo
            </h3>
            <div className="flex flex-col gap-1.5">
              <Link href="/practice" style={{ color: 'var(--accent)' }}>
                Kho bài tập L1–L5
              </Link>
              <Link href={nextGateHref} style={{ color: 'var(--accent)' }}>
                Cổng Mastery của Phase (Exam Mode)
              </Link>
              <Link href="/notes" style={{ color: 'var(--accent)' }}>
                Sổ ghi chú &amp; Ôn tập SM-2
              </Link>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
