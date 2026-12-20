'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Bookmark,
  CheckCircle2,
  Clock,
  Compass,
  FlaskConical,
  ListTree,
} from 'lucide-react';
import type { Exercise, GlossaryEntry, Lesson, LessonProgress } from '@/types/domain';
import {
  GRAPH_ASSESSMENTS,
  GRAPH_LESSONS,
  GRAPH_PROJECTS,
  getLessonNode,
  getModuleById,
  getPhaseById,
  getSourcesForLesson,
} from '@/lib/content/curriculum';
import { LAB_CATALOG } from '@/lib/labs/engines';
import { applyReadingProgress, summarizeLessonExerciseCounts } from '@/lib/assessments/mastery';
import {
  findActionablePrerequisiteId,
  getCurriculumActivityHref,
  getLessonMasteryGateId,
  getMissingPrerequisites,
} from '@/lib/curriculum/prerequisites';
import { readCurriculumProgress } from '@/lib/storage/curriculumProgress';
import {
  createDebouncedDraftSaver,
  db,
  ensureInitializedStorage,
  formatStorageQuotaErrorVi,
  isQuotaExceededError,
  recordStudySessionActivity,
  saveLessonNote,
  subscribeLiveQueryWhenVisible,
  type DebouncedDraftSaverController,
} from '@/lib/storage/db';
import { CodePlaygroundPanel } from '@/components/CodePlaygroundPanel';
import { ExerciseCard } from '@/components/ExerciseCard';
import { PageFoldBadge, SalamanderIllustration } from '@/components/ForgeMotifs';
import { MarkdownLesson } from '@/components/MarkdownLesson';
import { RuntimeNotice } from '@/components/RuntimeNotice';
import {
  LEARNING_PATH_META_VI,
  buildScheduleFromSnapshot,
  resolveLessonScheduleNavigation,
} from '@/components/adaptiveScheduleUi';
import { safeExternalUrl } from '@/lib/security/urls';

function updateLessonProgress(lessonId: string, update: (current: LessonProgress) => LessonProgress) {
  return db.transaction('rw', db.lessonProgress, async () => {
    const existing = await db.lessonProgress.get(lessonId);
    const next = update(existing ?? applyReadingProgress(undefined, lessonId, false));
    await db.lessonProgress.put(next);
    return next;
  });
}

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
  const linkedSources = getSourcesForLesson(lessonId, lesson?.sourceIds);
  const linkedLabs = LAB_CATALOG.filter((lab) => lab.linkedLessonId === lessonId);
  const phase = graphNode ? getPhaseById(graphNode.phaseId) : undefined;
  const mod = graphNode ? getModuleById(graphNode.moduleId) : undefined;

  const [snapshot, setSnapshot] = useState<Awaited<ReturnType<typeof readCurriculumProgress>>>();
  const [noteText, setNoteText] = useState('');
  const [noteConflict, setNoteConflict] = useState<{
    remoteNoteMarkdown: string;
    remoteUpdatedAt: string;
  } | null>(null);
  const [quizChoice, setQuizChoice] = useState<Record<string, number>>({});
  const [quizChecked, setQuizChecked] = useState<Record<string, boolean>>({});
  const [noteSavedMsg, setNoteSavedMsg] = useState('');
  const [progressError, setProgressError] = useState('');
  const [learningMode, setLearningMode] = useState<'all' | 'learn' | 'guided' | 'independent'>('all');
  const [showHiddenRequiredInMode, setShowHiddenRequiredInMode] = useState(false);

  const noteDirtyRef = useRef(false);
  const loadedNoteUpdatedAtRef = useRef<string | undefined>(undefined);
  const noteDraftSaverRef = useRef<DebouncedDraftSaverController | null>(null);

  const handleSelectLearningMode = (mode: 'all' | 'learn' | 'guided' | 'independent') => {
    setLearningMode(mode);
    setShowHiddenRequiredInMode(false);
  };

  const progress = snapshot?.officialLessonProgress.find((item) => item.lessonId === lessonId);
  const missingPrerequisites = snapshot ? getMissingPrerequisites(lessonId, snapshot.completedRefIds) : [];
  const isLocked = missingPrerequisites.length > 0;
  const activeSchedule = snapshot ? buildScheduleFromSnapshot(snapshot) : null;
  const currentRecommendedId = activeSchedule?.nextRecommendedRefId ?? null;
  const isCurrentRecommendedLesson = !isLocked && currentRecommendedId === lessonId;

  useEffect(() => {
    let active = true;
    if (!graphNode) return;
    noteDirtyRef.current = false;
    loadedNoteUpdatedAtRef.current = undefined;

    const noteSaver = createDebouncedDraftSaver({
      initialSavedValue: '',
      debounceMs: 900,
      persist: async (nextVal) => {
        const res = await saveLessonNote(lessonId, nextVal, {
          expectedBaseUpdatedAt: loadedNoteUpdatedAtRef.current,
        });
        if (!active) return;
        if (res.status === 'saved') {
          loadedNoteUpdatedAtRef.current = res.record.updatedAt;
          noteDirtyRef.current = false;
          setNoteConflict(null);
        } else if (res.status === 'unchanged') {
          if (res.record?.updatedAt) {
            loadedNoteUpdatedAtRef.current = res.record.updatedAt;
          }
          noteDirtyRef.current = false;
        } else if (res.status === 'conflict') {
          setNoteConflict({
            remoteNoteMarkdown: res.remoteNoteMarkdown,
            remoteUpdatedAt: res.remoteUpdatedAt,
          });
        }
      },
    });
    noteDraftSaverRef.current = noteSaver;

    const subscription = ensureInitializedStorage()
      .then(async () => {
        // ISS-04-010 & ISS-16-003: Read-only mount! Zero IDB writes when merely viewing or previewing a locked lesson.
        const saved = await db.lessonProgress.get(lessonId);
        if (!active) return;
        const initialNote = saved?.noteMarkdown ?? '';
        loadedNoteUpdatedAtRef.current = saved?.updatedAt;
        if (!noteDirtyRef.current) {
          noteSaver.markHydratedValue(initialNote);
          setNoteText(initialNote);
        }
        return subscribeLiveQueryWhenVisible(readCurriculumProgress, {
          next: (nextSnap) => {
            if (!active) return;
            setSnapshot(nextSnap);
            const remoteLessonRow = nextSnap.lessonProgress.find((p) => p.lessonId === lessonId);
            if (remoteLessonRow && !noteDirtyRef.current) {
              loadedNoteUpdatedAtRef.current = remoteLessonRow.updatedAt;
              noteSaver.markHydratedValue(remoteLessonRow.noteMarkdown);
              setNoteText(remoteLessonRow.noteMarkdown);
              setNoteConflict(null);
            }
          },
          error: () => {
            if (active) setProgressError('Chưa đọc được tiến độ. Hãy tải lại trang.');
          },
        });
      })
      .catch(() => {
        if (active) setProgressError('Chưa mở được dữ liệu học tập. Hãy tải lại trang.');
      });
    return () => {
      active = false;
      noteDraftSaverRef.current = null;
      void noteSaver.dispose().catch(() => undefined);
      void subscription.then((current) => current?.unsubscribe());
    };
  }, [lessonId, graphNode]);

  if (!graphNode) {
    return (
      <div className="space-y-4">
        <h1 className="text-xl font-semibold">Không tìm thấy bài học: {lessonId}</h1>
        <Link href="/learn" className="btn-secondary no-underline">
          <ArrowLeft size={15} strokeWidth={1.5} aria-hidden="true" />
          <span>Quay lại danh sách bài học</span>
        </Link>
      </div>
    );
  }

  const saveProgress = async (update: (current: LessonProgress) => LessonProgress) => {
    setProgressError('');
    try {
      const saved = await updateLessonProgress(lessonId, update);
      loadedNoteUpdatedAtRef.current = saved.updatedAt;
      return true;
    } catch (err) {
      setProgressError(
        isQuotaExceededError(err)
          ? formatStorageQuotaErrorVi('lưu tiến độ bài học')
          : 'Chưa lưu được tiến độ bài học. Hãy thử lại.',
      );
      return false;
    }
  };
  const handleMarkRead = async () => {
    const ok = await saveProgress((current) => applyReadingProgress(current, lessonId, true));
    if (ok) {
      void recordStudySessionActivity({
        activityRefId: lessonId,
        minutesSpent: Math.min(25, graphNode.estMinutes || 20),
      }).catch(() => undefined);
    }
    return ok;
  };

  const handleToggleBookmark = () =>
    saveProgress((current) => ({
      ...current,
      bookmarked: !current.bookmarked,
      updatedAt: new Date().toISOString(),
    }));

  const handleSaveNote = async (forceOverwrite = false) => {
    setNoteSavedMsg('');
    setProgressError('');
    noteDraftSaverRef.current?.cancelPending();
    try {
      const res = await saveLessonNote(lessonId, noteText, {
        expectedBaseUpdatedAt: loadedNoteUpdatedAtRef.current,
        forceOverwrite,
      });
      if (res.status === 'conflict') {
        setNoteConflict({
          remoteNoteMarkdown: res.remoteNoteMarkdown,
          remoteUpdatedAt: res.remoteUpdatedAt,
        });
        return;
      }
      if (res.record?.updatedAt) {
        loadedNoteUpdatedAtRef.current = res.record.updatedAt;
      }
      noteDirtyRef.current = false;
      noteDraftSaverRef.current?.markHydratedValue(noteText);
      setNoteConflict(null);
      setNoteSavedMsg('Đã lưu ghi chú.');
    } catch (err) {
      setProgressError(
        isQuotaExceededError(err)
          ? formatStorageQuotaErrorVi('lưu ghi chú bài học')
          : 'Chưa lưu được ghi chú bài học. Hãy thử lại.',
      );
    }
  };

  const coreExercises = exercises.filter((ex) => !ex.variantOfExerciseId);
  const variantExercises = exercises.filter((ex) => Boolean(ex.variantOfExerciseId));
  const hasVariantExercise = variantExercises.length > 0;
  const guidedFiltered = coreExercises.filter(
    (ex) =>
      ex.id === lesson?.guidedPracticeExerciseId ||
      (ex.level !== 'L5' && ex.modality !== 'COLD_START'),
  );
  const guidedExercises = guidedFiltered.length > 0 ? guidedFiltered : coreExercises;
  const independentFiltered = coreExercises.filter(
    (ex) =>
      Boolean(lesson?.independentPracticeExerciseIds?.includes(ex.id)) ||
      ex.level === 'L5' ||
      ex.modality === 'COLD_START',
  );
  const independentCoreExercises =
    independentFiltered.length > 0 ? independentFiltered : coreExercises;
  const activeModeCoreExercises =
    learningMode === 'guided'
      ? guidedExercises
      : learningMode === 'independent'
        ? independentCoreExercises
        : coreExercises;
  const activeModeCoreIds = new Set(activeModeCoreExercises.map((ex) => ex.id));
  const hiddenRequiredExercises = showHiddenRequiredInMode
    ? []
    : coreExercises.filter((ex) => !activeModeCoreIds.has(ex.id));
  const hiddenUnpassedRequired = hiddenRequiredExercises.filter(
    (ex) => !progress?.passedExerciseIds.includes(ex.id),
  );
  const visibleCoreExercises = showHiddenRequiredInMode
    ? coreExercises
    : activeModeCoreExercises;
  const showTheorySections = learningMode === 'all' || learningMode === 'learn';
  const showPracticeSection =
    learningMode === 'all' || learningMode === 'guided' || learningMode === 'independent';
  const coreExerciseIds = coreExercises.map((ex) => ex.id);
  const variantExerciseIds = variantExercises.map((ex) => ex.id);
  const exerciseCounts = summarizeLessonExerciseCounts(
    coreExerciseIds,
    variantExerciseIds,
    progress,
  );
  const corePassedCount = exerciseCounts.corePassedCount;
  const coreIndependentCount = exerciseCounts.coreIndependentCount;
  const variantIndependentCount = exerciseCounts.variantIndependentCount;
  const gateId = getLessonMasteryGateId(lessonId);
  const nextGateHref = gateId ? `/assessments/${gateId}` : '/onboarding';

  const navState =
    snapshot && activeSchedule
      ? resolveLessonScheduleNavigation({
          schedule: activeSchedule,
          lessonId,
          completedRefIds: snapshot.completedRefIds,
          quickReviewCredit: snapshot.quickReviewCredit,
        })
      : null;
  const isLessonOfficiallyCompleted = Boolean(navState?.isCompleted);

  const provenanceLabel = lesson
    ? lesson.translationStatus === 'HUMAN_REVIEWED'
      ? 'Đã được chuyên gia con người duyệt (HUMAN_REVIEWED)'
      : lesson.translationStatus === 'ORIGINAL_ENGLISH'
        ? 'Nguyên bản tiếng Anh (ORIGINAL_ENGLISH)'
        : lesson.translationStatus === 'MACHINE_TRANSLATED'
          ? 'Dịch tự động · 0 HUMAN_REVIEWED'
          : `AI biên soạn (${lesson.translationStatus}) · 0 HUMAN_REVIEWED`
    : null;

  return (
    <div className="lesson-reader space-y-4">
      {/* Compact Editorial Header — clears banner bloat so reading starts above the fold */}
      <header className="lesson-reader-heading flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/learn"
              className="text-xs font-medium no-underline hover:underline"
              style={{ color: 'var(--accent)' }}
            >
              ← Kho bài học / {phase?.titleVi ?? graphNode.phaseId}
            </Link>
            {isCurrentRecommendedLesson && <PageFoldBadge label="Đang học" />}
          </div>
          <h1>{graphNode.titleVi}</h1>
          <div className="lesson-meta-strip">
            <span>{mod?.titleVi ?? graphNode.moduleId}</span>
            <span className="inline-flex items-center gap-1 font-mono tabular-nums">
              <Clock size={12} strokeWidth={1.5} aria-hidden="true" />
              {graphNode.estMinutes} phút
            </span>
            <span>
              Trạng thái:{' '}
              <strong>
                {isLocked ? `${progress?.masteryState ?? 'NOT_STARTED'} (Xem trước)` : (progress?.masteryState ?? 'NOT_STARTED')}
              </strong>
            </span>
            {provenanceLabel && (
              <span
                className="rounded border px-1.5 py-0.5 text-[11px]"
                style={{
                  backgroundColor: 'var(--bg-subtle)',
                  borderColor: 'var(--border-hairline)',
                  color: 'var(--text-muted)',
                }}
              >
                Nguồn gốc: {provenanceLabel}
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button type="button" onClick={handleToggleBookmark} className="btn-secondary text-xs">
            <Bookmark size={14} strokeWidth={1.5} aria-hidden="true" />
            <span>{progress?.bookmarked ? 'Đã đánh dấu' : 'Đánh dấu bài'}</span>
          </button>
          <button type="button" onClick={handleMarkRead} className="btn-secondary text-xs">
            <CheckCircle2 size={14} strokeWidth={1.5} aria-hidden="true" />
            <span>{progress?.completedReading ? 'Đã đọc (LEARNING)' : 'Đánh dấu đã đọc'}</span>
          </button>
        </div>
      </header>

      {/* Unified Navigation & 6-Mode Strip */}
      {lesson && (
        <div className="space-y-2.5">
          <div className="lesson-toolbar-band">
            <nav aria-label="Mục lục bài học" className="lesson-jump">
              <span className="inline-flex items-center gap-1 text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                <ListTree size={13} strokeWidth={1.5} aria-hidden="true" />
                Mục lục:
              </span>
              <a
                href="#lesson-section-overview"
                onClick={() => {
                  if (!showTheorySections) handleSelectLearningMode('all');
                }}
              >
                Mục tiêu
              </a>
              <a
                href="#lesson-section-explanation"
                onClick={() => {
                  if (!showTheorySections) handleSelectLearningMode('all');
                }}
              >
                Lý thuyết &amp; ví dụ
              </a>
              {exercises.length > 0 && (
                <a
                  href="#lesson-section-practice"
                  onClick={() => {
                    if (!showPracticeSection) handleSelectLearningMode('all');
                  }}
                >
                  Thực hành
                </a>
              )}
              <a href="#lesson-section-notes">Ghi chú</a>
            </nav>

            <RuntimeNotice runtime={graphNode.executionRuntime} compact />
          </div>

          <section aria-label="6 chế độ học tập" className="surface-card px-3.5 py-2.5 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    { id: 'all', label: 'Đầy đủ (Mặc định)' },
                    { id: 'learn', label: '1. Học lý thuyết & Trace' },
                    { id: 'guided', label: '2. Thực hành có hướng dẫn (L1–L4)' },
                    { id: 'independent', label: '3. Tự luyện độc lập (Khóa gợi ý đầu)' },
                  ] as const
                ).map((mode) => {
                  const active = learningMode === mode.id;
                  return (
                    <button
                      key={mode.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => handleSelectLearningMode(mode.id)}
                      className={active ? 'btn-primary text-xs' : 'btn-secondary text-xs'}
                    >
                      {mode.label}
                    </button>
                  );
                })}
              </div>
              <div className="flex flex-wrap items-center gap-1.5 text-xs">
                <Link href="/notes" className="btn-secondary text-xs no-underline">
                  4. Ôn tập SM-2
                </Link>
                <Link href={nextGateHref} className="btn-secondary text-xs no-underline">
                  5. Thi kiểm tra (0 gợi ý)
                </Link>
                <Link href="/projects" className="btn-secondary text-xs no-underline">
                  6. Dự án thực chiến
                </Link>
              </div>
            </div>

            {learningMode !== 'all' && (
              <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                {learningMode === 'learn' &&
                  'Đang tập trung đọc sâu lý thuyết, sơ đồ luồng dữ liệu, trace từng bước và câu hỏi kiểm tra nhanh.'}
                {learningMode === 'guided' && (
                  <>
                    {`Đang lọc ${guidedExercises.length} bài thực hành có khung dẫn dắt (mở dần gợi ý L1–L4 khi bí, hạn chế bấm L6).`}
                    {hiddenRequiredExercises.length > 0 &&
                      ` Đang ẩn ${hiddenRequiredExercises.length} bài bắt buộc khác của bài học.`}
                  </>
                )}
                {learningMode === 'independent' && (
                  <>
                    {`Đang bật Chế độ Tự luyện độc lập (${independentCoreExercises.length} bài cốt lõi + ${variantExercises.length} biến thể): gợi ý bị khóa cho tới sau lần chạy thử đầu tiên.`}
                    {hiddenRequiredExercises.length > 0 &&
                      ` Đang ẩn ${hiddenRequiredExercises.length} bài bắt buộc khác của bài học.`}
                  </>
                )}
              </div>
            )}
          </section>
        </div>
      )}

      {!lesson && <RuntimeNotice runtime={graphNode.executionRuntime} />}
      {progressError && (
        <p role="alert" className="text-sm" style={{ color: 'var(--danger)' }}>
          {progressError}
        </p>
      )}
      {lessonId === 'lesson-p00-01' && (
        <aside
          aria-label="Gợi ý phân bổ buổi học đầu tiên"
          className="surface-subtle border p-3.5 text-xs leading-relaxed"
          style={{ borderColor: 'var(--border-hairline)', color: 'var(--text-secondary)' }}
        >
          <strong style={{ color: 'var(--text-primary)' }}>
            Điểm dừng linh hoạt cho buổi học ngắn (20–25 phút):
          </strong>{' '}
          Nếu quỹ thời gian hôm nay hạn hẹp, bạn có thể hoàn tất trọn vẹn{' '}
          <strong>Chặng A (~20 phút ngay trên trình duyệt)</strong> gồm đọc lý thuyết và giải 2 bài tập bắt buộc ở cuối trang; phần{' '}
          <strong>Chặng B (~20 phút tạo <code>.venv</code> PowerShell trên máy cá nhân)</strong> có thể làm riêng vào buổi tiếp theo trước khi sang Phase 2.
        </aside>
      )}

      {missingPrerequisites.length > 0 && (
        <aside aria-label="Điều kiện tiên quyết" className="lesson-preview surface-card p-3.5 text-sm">
          <p className="mt-0 mb-1.5 font-medium">
            Bạn có thể đọc trước bài này; lộ trình chính thức sẽ ghi nhận sau khi bạn hoàn thành:
          </p>
          <ul className="mb-0 pl-5 text-xs space-y-0.5">
            {missingPrerequisites.map((item) => (
              <li key={item.id}>
                <Link href={item.href}>{item.titleVi}</Link>
              </li>
            ))}
          </ul>
        </aside>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_280px] xl:items-start gap-6">
        <div className="space-y-6 min-w-0">
          {!lesson ? (
            <section className="surface-card p-5 space-y-3">
              <h2 className="text-base font-semibold m-0">Khung bài học trong lộ trình tổng thể</h2>
              <p className="text-sm m-0" style={{ color: 'var(--text-secondary)' }}>
                Bài học này nằm trong bản đồ {GRAPH_LESSONS.length} bài học hoạt động và đang chờ biên soạn tệp JSON 27 điểm.
              </p>
              {graphNode.prerequisites.length > 0 && (
                <div className="text-xs font-mono" style={{ color: 'var(--text-muted)' }}>
                  Tiên quyết: {graphNode.prerequisites.join(', ')}
                </div>
              )}
            </section>
          ) : (
            <div className="lesson-reader-content space-y-6">
              {showTheorySections && (
                <>
                  <section id="lesson-section-overview" className="surface-card p-6 space-y-4">
                    <div>
                      <h2 className="text-lg font-semibold m-0 mb-2.5">Mục tiêu học tập</h2>
                      <ul className="m-0 pl-5 space-y-1.5 prose-lesson">
                        {lesson.learningObjectivesVi.map((obj, idx) => (
                          <li key={idx}>
                            <MarkdownLesson inline content={obj} />
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div
                      className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 border-t"
                      style={{ borderColor: 'var(--border-hairline)' }}
                    >
                      <div>
                        <h3 className="text-sm font-semibold m-0 mb-1">Vì sao bài này quan trọng?</h3>
                        <p className="text-sm m-0 leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                          <MarkdownLesson inline content={lesson.whyItMattersVi} />
                        </p>
                      </div>
                      <div>
                        <h3 className="text-sm font-semibold m-0 mb-1">Liên hệ phỏng vấn &amp; thực tập</h3>
                        <p className="text-sm m-0 leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                          <MarkdownLesson inline content={lesson.careerRelevanceVi} />
                        </p>
                      </div>
                    </div>

                    <div
                      className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 border-t"
                      style={{ borderColor: 'var(--border-hairline)' }}
                    >
                      <div>
                        <h3 className="text-sm font-semibold m-0 mb-1">Đối chiếu từ C++</h3>
                        <p className="text-sm m-0 leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                          <MarkdownLesson inline content={lesson.quickRecallVi} />
                        </p>
                      </div>
                      <div>
                        <h3 className="text-sm font-semibold m-0 mb-1">Hình dung trực quan</h3>
                        <p className="text-sm m-0 leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                          <MarkdownLesson inline content={lesson.everydayAnalogyVi} />
                        </p>
                      </div>
                    </div>

                    <div className="surface-subtle p-4">
                      <MarkdownLesson content={lesson.technicalDefinitionVi} />
                    </div>
                  </section>

                  {/* Content-Linked Interactive AI Lab Callout (when LAB_CATALOG links this lessonId) */}
                  {linkedLabs.length > 0 && (
                    <section
                      aria-label="Phòng thí nghiệm AI tương tác của bài học"
                      className="surface-card p-5 space-y-3"
                      style={{ borderColor: 'var(--border-strong)' }}
                    >
                      {linkedLabs.map((lab) => (
                        <div key={lab.id} className="flex flex-wrap items-center justify-between gap-4">
                          <div className="space-y-1 min-w-0 max-w-2xl">
                            <div
                              className="inline-flex items-center gap-1.5 text-xs font-semibold"
                              style={{ color: 'var(--accent)' }}
                            >
                              <FlaskConical size={14} strokeWidth={1.5} aria-hidden="true" />
                              <span>Mô phỏng trực quan gắn liền với bài học</span>
                            </div>
                            <h3 className="text-base font-semibold m-0">{lab.titleVi}</h3>
                            <p className="text-sm m-0" style={{ color: 'var(--text-secondary)' }}>
                              {lab.summaryVi}
                            </p>
                            <p className="text-xs m-0" style={{ color: 'var(--text-muted)' }}>
                              {lab.disclosureVi}
                            </p>
                          </div>
                          <Link href={`/labs/${lab.id}`} className="btn-secondary no-underline shrink-0">
                            <FlaskConical size={14} strokeWidth={1.5} aria-hidden="true" />
                            <span>Mở mô phỏng tương tác</span>
                          </Link>
                        </div>
                      ))}
                    </section>
                  )}

                  <section id="lesson-section-explanation" className="surface-card p-6 space-y-5">
                    <h2 className="text-lg font-semibold m-0">Giải thích chi tiết từng bước</h2>
                    {lesson.diagramMermaidOrSvgNote && (
                      <div
                        className="rounded-lg border p-4 space-y-2"
                        style={{
                          backgroundColor: 'var(--bg-subtle)',
                          borderColor: 'var(--border-strong)',
                        }}
                      >
                        <div className="text-xs font-semibold" style={{ color: 'var(--accent)' }}>
                          Sơ đồ luồng bộ nhớ &amp; dữ liệu
                        </div>
                        <div style={{ color: 'var(--text-primary)' }}>
                          <MarkdownLesson content={lesson.diagramMermaidOrSvgNote} />
                        </div>
                      </div>
                    )}

                    <MarkdownLesson content={lesson.stepByStepExplanationMarkdownVi} />

                    <div
                      className="border-t pt-5"
                      style={{ borderColor: 'var(--border-hairline)' }}
                    >
                      <h3 className="text-base font-semibold m-0 mb-2.5">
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

                  <section className="surface-card p-6 space-y-3">
                    <h3 className="text-base font-semibold m-0">Giải thích từng dòng ví dụ</h3>
                    <ul className="m-0 pl-5 space-y-1.5 prose-lesson">
                      {lesson.runnableCodeExample.lineExplanationsVi.map((exp, idx) => (
                        <li key={idx}>
                          <MarkdownLesson inline content={exp} />
                        </li>
                      ))}
                    </ul>
                  </section>

                  <section className="surface-card p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <h2 className="text-base font-semibold m-0 mb-2.5">Ngộ nhận phổ biến từ C++</h2>
                      <ul
                        className="m-0 pl-5 space-y-1.5 text-sm leading-relaxed"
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
                      <h2 className="text-base font-semibold m-0 mb-2.5">
                        Lỗi thường gặp &amp; Cách tự debug
                      </h2>
                      <ul
                        className="m-0 pl-5 space-y-1.5 text-sm leading-relaxed"
                        style={{ color: 'var(--text-secondary)' }}
                      >
                        {lesson.commonErrorsVi.map((err, idx) => (
                          <li key={idx}>
                            <MarkdownLesson inline content={err} />
                          </li>
                        ))}
                      </ul>
                      <p className="text-xs mt-3 m-0" style={{ color: 'var(--text-muted)' }}>
                        <strong>Kỹ thuật kiểm tra:</strong>{' '}
                        <MarkdownLesson inline content={lesson.debuggingInstructionsVi} />
                      </p>
                    </div>
                  </section>

                  {learningMode === 'learn' && exercises.length > 0 && (
                    <div className="surface-subtle p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
                      <span>
                        Đã đọc xong lý thuyết và chạy thử ví dụ? Chuyển sang rèn tay có hướng dẫn hoặc tự luyện độc lập:
                      </span>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          className="btn-primary text-xs"
                          onClick={() => handleSelectLearningMode('guided')}
                        >
                          Sang 2. Thực hành có hướng dẫn →
                        </button>
                        <button
                          type="button"
                          className="btn-secondary text-xs"
                          onClick={() => handleSelectLearningMode('independent')}
                        >
                          Sang 3. Tự luyện độc lập →
                        </button>
                      </div>
                    </div>
                  )}
                </>
              )}

              {showPracticeSection && (
                <section id="lesson-section-practice" className="space-y-4">
                  <div>
                    <h2 className="text-xl font-semibold m-0">Thực hành L1–L5</h2>
                    <p className="text-xs mt-1 m-0" style={{ color: 'var(--text-muted)' }}>
                      Quy tắc Mastery: <MarkdownLesson inline content={lesson.masteryGateRuleVi} />{' '}
                      (Cần giải đạt toàn bộ {coreExercises.length} bài tập bắt buộc để bài học chuyển sang{' '}
                      <code>PRACTICED</code>; bấm &quot;Đánh dấu đã đọc&quot; chỉ ghi nhận{' '}
                      <code>LEARNING</code>).
                    </p>
                  </div>

                  {hiddenRequiredExercises.length > 0 && (
                    <div
                      role="status"
                      className="rounded-md border p-3.5 space-y-2.5 text-xs"
                      style={{
                        backgroundColor:
                          hiddenUnpassedRequired.length > 0 ? 'var(--warning-soft)' : 'var(--bg-subtle)',
                        borderColor:
                          hiddenUnpassedRequired.length > 0 ? 'var(--warning)' : 'var(--border-strong)',
                        color: 'var(--text-primary)',
                      }}
                    >
                      <p className="m-0 leading-relaxed">
                        Chế độ này đang ẩn <strong>{hiddenRequiredExercises.length}</strong> bài bắt buộc:{' '}
                        {hiddenRequiredExercises.map((ex, idx) => (
                          <span key={ex.id}>
                            {idx > 0 ? ', ' : ''}
                            <MarkdownLesson inline content={ex.titleVi} />
                          </span>
                        ))}
                        ; còn <strong>{hiddenUnpassedRequired.length}</strong> bài chưa đạt. Bài học giữ trạng thái{' '}
                        <code>{progress?.masteryState ?? 'LEARNING'}</code> (
                        <span className="tabular-nums">
                          {corePassedCount}/{coreExercises.length}
                        </span>
                        ) cho tới khi hoàn thành toàn bộ bài bắt buộc.
                      </p>
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          className="btn-primary text-xs"
                          onClick={() => setShowHiddenRequiredInMode(true)}
                        >
                          Hiện thêm {hiddenRequiredExercises.length} bài bắt buộc đang ẩn
                        </button>
                        <button
                          type="button"
                          className="btn-secondary text-xs"
                          onClick={() => handleSelectLearningMode('all')}
                        >
                          Về Chế độ Đầy đủ
                        </button>
                      </div>
                    </div>
                  )}

                  {visibleCoreExercises.map((ex) => (
                    <ExerciseCard
                      key={ex.id}
                      exercise={ex}
                      independentMode={learningMode === 'independent'}
                      hasVariantExercise={hasVariantExercise}
                      lessonExerciseIds={coreExerciseIds}
                    />
                  ))}

                  {learningMode === 'guided' && (
                    <div className="surface-subtle p-3.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span>Đã hoàn thành bài dẫn dắt? Hãy thử sức ở chế độ khóa gợi ý đầu:</span>
                      <button
                        type="button"
                        className="btn-primary text-xs"
                        onClick={() => handleSelectLearningMode('independent')}
                      >
                        Chuyển sang 3. Tự luyện độc lập →
                      </button>
                    </div>
                  )}

                  {learningMode !== 'guided' && variantExercises.length > 0 && (
                    <div className="space-y-3 pt-2">
                      <div
                        className="rounded-md border p-3 text-xs"
                        style={{
                          backgroundColor: 'var(--bg-subtle)',
                          borderColor: 'var(--border-hairline)',
                          color: 'var(--text-secondary)',
                        }}
                      >
                        <strong>Bài tập biến thể (Tự luyện thêm / Khôi phục Mastery):</strong> Nếu ở bài
                        bắt buộc bên trên bạn đã mở lời giải L6 hoặc chọn sai trắc nghiệm ở lần đầu, hãy
                        tự giải độc lập bài biến thể tương ứng bên dưới (chỉ dùng tối đa gợi ý L4) để
                        khôi phục điều kiện lên <code>MASTERED</code>.
                      </div>
                      {variantExercises.map((ex) => (
                        <ExerciseCard
                          key={ex.id}
                          exercise={ex}
                          independentMode={learningMode === 'independent'}
                          hasVariantExercise={hasVariantExercise}
                          lessonExerciseIds={coreExerciseIds}
                        />
                      ))}
                    </div>
                  )}
                </section>
              )}

              {lesson.quizChecks.length > 0 && (
                <section className="surface-card p-6 space-y-4">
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
                              className="flex items-start gap-2.5 rounded-md border p-2.5 text-sm cursor-pointer"
                              style={{
                                borderColor:
                                  picked === idx ? 'var(--accent)' : 'var(--border-hairline)',
                                backgroundColor:
                                  picked === idx ? 'var(--accent-soft)' : 'var(--bg-surface)',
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
                            className="rounded-md border p-3 text-xs"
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

              <section className="surface-card p-6 space-y-4">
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
            <section className="surface-card p-6 space-y-2">
              <h2 className="text-base font-semibold m-0">
                Tài liệu tra cứu chính thức (Tự chọn — không tính vào trần 420 phút/tuần)
              </h2>
              <p className="text-xs m-0" style={{ color: 'var(--text-muted)' }}>
                Chỉ dùng để tra cứu mục liên quan khi cần đào sâu; thời lượng bên dưới là ước lượng tổng
                của tài liệu gốc bên ngoài, không phải bài bắt buộc trong tuần.
              </p>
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
                      ({src.org} · tài liệu gốc ~{src.estMinutes}p, tra cứu tự chọn)
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section id="lesson-section-notes" className="surface-card p-6 space-y-3">
            <h2 className="text-base font-semibold m-0">Ghi chú cá nhân cho bài học</h2>
            <textarea
              aria-label="Ghi chú cá nhân cho bài học"
              value={noteText}
              onChange={(e) => {
                const nextVal = e.target.value;
                noteDirtyRef.current = true;
                setNoteText(nextVal);
                setNoteSavedMsg('');
                noteDraftSaverRef.current?.schedule(nextVal);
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
            {noteConflict && (
              <div
                role="alert"
                className="rounded-md border p-3 text-xs space-y-2"
                style={{
                  backgroundColor: 'var(--warning-soft)',
                  borderColor: 'var(--warning)',
                  color: 'var(--text-primary)',
                }}
              >
                <div>
                  <strong>Phát hiện cập nhật từ tab khác:</strong> Ghi chú của bài học này vừa được lưu mới hơn ở một tab khác. Hãy chọn cách xử lý để không mất dữ liệu:
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    className="btn-secondary text-xs"
                    onClick={() => {
                      noteDirtyRef.current = false;
                      loadedNoteUpdatedAtRef.current = noteConflict.remoteUpdatedAt;
                      noteDraftSaverRef.current?.markHydratedValue(noteConflict.remoteNoteMarkdown);
                      setNoteText(noteConflict.remoteNoteMarkdown);
                      setNoteConflict(null);
                      setNoteSavedMsg('Đã đồng bộ bản ghi chú mới nhất từ tab kia.');
                    }}
                  >
                    Tải bản mới từ tab kia
                  </button>
                  <button
                    type="button"
                    className="btn-primary text-xs"
                    onClick={() => void handleSaveNote(true)}
                  >
                    Ghi đè bằng ghi chú hiện tại
                  </button>
                </div>
              </div>
            )}
            <div className="flex flex-wrap items-center gap-3">
              <button type="button" onClick={() => void handleSaveNote(false)} className="btn-secondary text-xs">
                Lưu ghi chú vào IndexedDB
              </button>
              {noteSavedMsg && (
                <span role="status" className="text-xs" style={{ color: 'var(--success)' }}>
                  {noteSavedMsg}
                </span>
              )}
            </div>
          </section>

          {navState && (
            <section
              aria-label="Bước học tiếp theo trong lộ trình"
              className="surface-card p-5 space-y-3"
              style={{ borderColor: 'var(--border-strong)' }}
            >
              {navState.scheduledFollowUpDrills.length > 0 && !navState.isLocked && (
                <div
                  className="rounded-md border p-3 text-xs flex flex-wrap items-center justify-between gap-2"
                  style={{
                    backgroundColor: 'var(--bg-subtle)',
                    borderColor: 'var(--border-hairline)',
                  }}
                >
                  <div>
                    <strong style={{ color: 'var(--accent)' }}>Bài bù / Luyện tập tăng cường gắn liền sau bài này:</strong>{' '}
                    {navState.scheduledFollowUpDrills.map((d) => d.titleVi).join(' · ')}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {navState.scheduledFollowUpDrills.map((drill) => (
                      <Link key={drill.refId} href={drill.href} className="btn-secondary text-xs no-underline">
                        <span>Mở bài bù ({drill.minutes}p)</span>
                        <ArrowRight size={13} strokeWidth={1.5} aria-hidden="true" />
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-4">
                {navState.isLocked ? (
                  <>
                    <div className="space-y-1 max-w-2xl">
                      <div className="text-xs font-semibold" style={{ color: 'var(--warning)' }}>
                        Đang xem trước bài học (chờ mở khóa điều kiện tiên quyết)
                      </div>
                      <div className="text-base font-semibold">
                        Hoàn thành mục tiên quyết để mở khóa chính thức:{' '}
                        {missingPrerequisites[0]?.titleVi ?? navState.nextStep.titleVi}
                      </div>
                      <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                        Bài học này chưa mở khóa trong lịch hiện tại nên chưa hiển thị tuần hoàn tất hay con dấu hoàn thành.
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {missingPrerequisites[0] && (
                        <Link href={missingPrerequisites[0].href} className="btn-primary no-underline">
                          <span>Mở mục tiên quyết</span>
                          <ArrowRight size={15} strokeWidth={1.5} aria-hidden="true" />
                        </Link>
                      )}
                      <Link href={navState.fallbackRoadmapHref} className="btn-secondary no-underline">
                        <Compass size={15} strokeWidth={1.5} aria-hidden="true" />
                        <span>Quay về lộ trình</span>
                      </Link>
                    </div>
                  </>
                ) : !navState.inActiveSchedule ? (
                  <>
                    <div className="space-y-1 max-w-2xl">
                      <div className="text-xs font-semibold" style={{ color: 'var(--accent)' }}>
                        {navState.isSkippedByQuickReview
                          ? 'Bài cơ bản đã được rút gọn theo kết quả QUICK_REVIEW'
                          : `Bài học tự chọn ngoài lịch cá nhân (${LEARNING_PATH_META_VI[navState.learningPath].titleVi})`}
                      </div>
                      <div className="text-base font-semibold">
                        {navState.isSkippedByQuickReview
                          ? 'Bạn đã được miễn học bắt buộc bài cơ bản này và vẫn có thể ôn tự do'
                          : `Bài này không nằm trong chuỗi tuần bắt buộc của nhánh ${LEARNING_PATH_META_VI[navState.learningPath].titleVi}`}
                      </div>
                      <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                        Quay về lộ trình thích ứng để tiếp tục đúng thứ tự bài học của bạn.
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Link href={navState.fallbackRoadmapHref} className="btn-primary no-underline">
                        <Compass size={15} strokeWidth={1.5} aria-hidden="true" />
                        <span>Quay về lộ trình</span>
                      </Link>
                      {currentRecommendedId && currentRecommendedId !== lessonId && (
                        <Link href={navState.recommendedHref} className="btn-secondary no-underline">
                          <span>
                            Mở mục đang học:{' '}
                            {getLessonNode(currentRecommendedId)?.titleVi ??
                              GRAPH_ASSESSMENTS.find((a) => a.id === currentRecommendedId)?.titleVi ??
                              GRAPH_PROJECTS.find((p) => p.id === currentRecommendedId)?.titleVi ??
                              currentRecommendedId}
                          </span>
                          <ArrowRight size={15} strokeWidth={1.5} aria-hidden="true" />
                        </Link>
                      )}
                    </div>
                  </>
                ) : navState.nextStep.kind === 'next-activity' ? (
                  (() => {
                    const needsCurrentCompletion = Boolean(
                      navState.nextStep.requiresCurrentLessonCompletion ||
                        (!isLessonOfficiallyCompleted && navState.nextStep.isTargetLocked),
                    );
                    const blockedUnlockId =
                      !needsCurrentCompletion && navState.nextStep.isTargetLocked && navState.nextStep.refId
                        ? findActionablePrerequisiteId(navState.nextStep.refId, snapshot?.completedRefIds)
                        : null;
                    return (
                      <>
                        <div className="space-y-1 max-w-2xl">
                          <div className="text-xs font-semibold" style={{ color: 'var(--accent)' }}>
                            Bước tiếp theo trong lộ trình ({LEARNING_PATH_META_VI[navState.learningPath].titleVi}
                            {navState.nextStep.week ? ` · Tuần ${navState.nextStep.week}` : ''})
                          </div>
                          <div className="text-base font-semibold">{navState.nextStep.titleVi}</div>
                          <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                            {isLessonOfficiallyCompleted
                              ? `Đã hoàn tất bài học này. Sẵn sàng sang bước kế tiếp${navState.nextStep.minutes ? ` (~${navState.nextStep.minutes} phút)` : ''}.`
                              : navState.isSplitAcrossParts
                                ? `Bài học đang được chia thành ${navState.parts.length} phần theo ngân sách tuần (Tuần ${navState.rawScheduledWeeks.join('–')}); hoàn thành đủ ${coreExercises.length} bài tập bắt buộc ở trên để mở khóa chính thức bước kế tiếp${navState.nextStep.minutes ? ` (~${navState.nextStep.minutes} phút)` : ''}.`
                                : `Hoàn thành đủ ${coreExercises.length} bài tập bắt buộc ở trên trước khi chuyển sang bước kế tiếp${navState.nextStep.minutes ? ` (~${navState.nextStep.minutes} phút)` : ''}.`}
                          </div>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {needsCurrentCompletion && coreExercises.length > 0 ? (
                            <>
                              <button
                                type="button"
                                className="btn-primary"
                                onClick={() => {
                                  if (!showPracticeSection) handleSelectLearningMode('all');
                                  requestAnimationFrame(() => {
                                    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
                                    document.getElementById('lesson-section-practice')?.scrollIntoView({
                                      behavior: prefersReduced ? 'auto' : 'smooth',
                                      block: 'start',
                                    });
                                  });
                                }}
                              >
                                <ArrowUp size={15} strokeWidth={1.5} aria-hidden="true" />
                                <span>Hoàn thành bài tập bắt buộc ở trên</span>
                              </button>
                              <Link href={navState.nextStep.href} className="btn-secondary no-underline">
                                <span>Xem trước bước kế tiếp</span>
                                <ArrowRight size={15} strokeWidth={1.5} aria-hidden="true" />
                              </Link>
                            </>
                          ) : blockedUnlockId ? (
                            <>
                              <Link href={getCurriculumActivityHref(blockedUnlockId)} className="btn-primary no-underline">
                                <span>Mở mục tiên quyết cần hoàn thành</span>
                                <ArrowRight size={15} strokeWidth={1.5} aria-hidden="true" />
                              </Link>
                              <Link href={navState.nextStep.href} className="btn-secondary no-underline">
                                <span>Xem trước bước kế tiếp</span>
                              </Link>
                            </>
                          ) : (
                            <Link href={navState.nextStep.href} className="btn-primary no-underline">
                              <span>Tiếp tục lộ trình</span>
                              <ArrowRight size={15} strokeWidth={1.5} aria-hidden="true" />
                            </Link>
                          )}
                        </div>
                      </>
                    );
                  })()
                ) : (
                  <>
                    <div className="space-y-1">
                      <div className="text-xs font-semibold" style={{ color: 'var(--accent)' }}>
                        Chặng cuối trong lịch học ({LEARNING_PATH_META_VI[navState.learningPath].titleVi})
                      </div>
                      <div className="text-base font-semibold">{navState.nextStep.titleVi}</div>
                    </div>
                    <Link href={navState.fallbackRoadmapHref} className="btn-primary no-underline">
                      <Compass size={15} strokeWidth={1.5} aria-hidden="true" />
                      <span>Quay về lộ trình</span>
                    </Link>
                  </>
                )}
              </div>
            </section>
          )}
        </div>

        <aside
          aria-label="Trợ lý tra cứu bài học"
          className="surface-card p-4 space-y-4 xl:sticky xl:top-16"
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold m-0">Trạng thái &amp; Mastery</h2>
              <p className="text-xs mt-1 m-0" style={{ color: 'var(--text-secondary)' }}>
                Hiện tại: <strong>{progress?.masteryState ?? 'NOT_STARTED'}</strong> · Bài bắt buộc đạt:{' '}
                <span className="tabular-nums">
                  {corePassedCount}/{coreExercises.length}
                </span>{' '}
                · Độc lập:{' '}
                <span className="tabular-nums">
                  {coreIndependentCount}/{coreExercises.length}
                </span>
                {variantIndependentCount > 0 && (
                  <>
                    {' '}
                    · Biến thể tự luyện:{' '}
                    <span className="tabular-nums">+{variantIndependentCount}</span>
                  </>
                )}
              </p>
              {(learningMode === 'guided' || learningMode === 'independent') &&
                hiddenRequiredExercises.length > 0 && (
                  <p className="text-[11px] mt-1.5 m-0" style={{ color: 'var(--text-muted)' }}>
                    Bộ lọc chế độ đang ẩn {hiddenRequiredExercises.length} bài bắt buộc (
                    {hiddenUnpassedRequired.length} bài chưa đạt).
                  </p>
                )}
            </div>
            {!isLocked && progress?.masteryState === 'MASTERED' && (
              <SalamanderIllustration pose="stamp" widthPx={64} decorative />
            )}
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
              {linkedLabs[0] && (
                <Link href={`/labs/${linkedLabs[0].id}`} style={{ color: 'var(--accent)' }}>
                  Mô phỏng {linkedLabs[0].titleVi}
                </Link>
              )}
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
