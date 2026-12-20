'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Check,
  CircleHelp,
  Clock,
  Code2,
  Compass,
  FlaskConical,
  RotateCcw,
  Target,
} from 'lucide-react';
import type { LearningPath } from '@/types/domain';
import {
  computeReturningHiatusInfo,
  ensureInitializedStorage,
  subscribeLiveQueryWhenVisible,
  updateUserProfile,
} from '@/lib/storage/db';
import { readCurriculumProgress } from '@/lib/storage/curriculumProgress';
import {
  CAREER_TARGETS,
  GRAPH_ASSESSMENTS,
  GRAPH_LESSONS,
  GRAPH_PROJECTS,
  getLessonNode,
  getPhaseById,
} from '@/lib/content/curriculum';
import { CAREER_TARGET_VI } from '@/lib/content/careerTranslations';
import {
  prioritizeSm2Backlog,
  summarizeMasteryProgressCounts,
} from '@/lib/assessments/mastery';
import {
  findActionablePrerequisiteId,
  getCurriculumActivityHref,
} from '@/lib/curriculum/prerequisites';
import { resolveActiveLearningPath } from '@/lib/scheduling/planner';
import {
  LEARNING_PATH_META_VI,
  buildScheduleFromSnapshot,
  formatScheduledActivityTitle,
  resolveScheduledActivityHref,
  stripActivityPartSuffix,
} from '@/components/adaptiveScheduleUi';
import { PageFoldBadge, SalamanderIllustration, type SalamanderPose } from '@/components/ForgeMotifs';

const SM2_DAILY_BATCH_SIZE = 15;

export default function DashboardPage() {
  const [snapshot, setSnapshot] = useState<Awaited<ReturnType<typeof readCurriculumProgress>>>();
  const [storageError, setStorageError] = useState(false);

  useEffect(() => {
    let active = true;
    const subscription = ensureInitializedStorage()
      .then(() => {
        if (!active) return;
        return subscribeLiveQueryWhenVisible(readCurriculumProgress, {
          next: (snap) => {
            if (active) setSnapshot(snap);
          },
          error: () => {
            if (active) setStorageError(true);
          },
        });
      })
      .catch(() => {
        if (active) setStorageError(true);
      });
    return () => {
      active = false;
      void subscription.then((current) => current?.unsubscribe());
    };
  }, []);

  const profile = snapshot?.profile;
  const progressList = snapshot?.officialLessonProgress ?? [];
  const sm2Backlog = prioritizeSm2Backlog(
    snapshot?.reviewSchedules ?? [],
    new Date(),
    SM2_DAILY_BATCH_SIZE,
  );

  const schedule = buildScheduleFromSnapshot({
    profile,
    completedRefIds: snapshot?.completedRefIds,
    quickReviewCredit: snapshot?.quickReviewCredit,
  });
  const activeLearningPath =
    schedule.learningPath ??
    resolveActiveLearningPath({
      learningPath: profile?.learningPath,
      activeCareerTargetId: profile?.activeCareerTargetId,
    });

  const masteryCounts = summarizeMasteryProgressCounts(progressList);
  const masteredCount = masteryCounts.masteredCount;
  const reviewNeededCount = masteryCounts.reviewNeededCount;
  const practicedCount = masteryCounts.practicedCount + masteryCounts.assessmentPassedCount;
  const learningCount = masteryCounts.learningCount;

  const activeCareer =
    CAREER_TARGETS.find((t) => t.id === profile?.activeCareerTargetId) ??
    (activeLearningPath === 'DATA_ANALYST'
      ? CAREER_TARGETS.find((t) => t.id === 'career-da-intern')
      : undefined) ??
    CAREER_TARGETS[0];
  const activeVi = activeCareer ? CAREER_TARGET_VI[activeCareer.id] : undefined;

  const blockedUnlockId =
    schedule.terminationReason === 'BLOCKED_PREREQUISITES' && schedule.blockedNextRefId
      ? (findActionablePrerequisiteId(schedule.blockedNextRefId, snapshot?.completedRefIds) ??
        schedule.blockedNextRefId)
      : null;

  const nextRefId = schedule.nextRecommendedRefId ?? blockedUnlockId;
  const nextLesson = nextRefId ? getLessonNode(nextRefId) : undefined;
  const nextPhase = nextLesson ? getPhaseById(nextLesson.phaseId) : undefined;
  const nextAssess = GRAPH_ASSESSMENTS.find((a) => a.id === nextRefId);
  const nextProj = GRAPH_PROJECTS.find((p) => p.id === nextRefId);
  const nextLabel =
    nextLesson?.titleVi ?? nextAssess?.titleVi ?? nextProj?.titleVi ?? nextRefId;

  const milestoneGateId =
    activeLearningPath === 'DATA_ANALYST' ? 'assess-da-mastery' : 'assess-p06-mastery';
  const milestoneGateLabelVi =
    activeLearningPath === 'DATA_ANALYST'
      ? 'Cổng Mastery Phân tích Dữ liệu'
      : 'Cổng Computer Vision';
  const milestoneGateWeek = schedule.weeks.findLast((week) =>
    week.activities.some((activity) => stripActivityPartSuffix(activity.refId) === milestoneGateId),
  )?.week;

  const activeWeek =
    schedule.weeks.find((week) =>
      week.activities.some((activity) => stripActivityPartSuffix(activity.refId) === nextRefId),
    ) ?? schedule.weeks[0];
  const nextActivity = activeWeek?.activities.find(
    (activity) => stripActivityPartSuffix(activity.refId) === nextRefId,
  );

  const completedRefs = snapshot?.completedRefIds;
  const nextLessonProgress = nextRefId
    ? progressList.find((item) => item.lessonId === nextRefId)
    : undefined;
  const nextAttemptsCount = nextRefId
    ? (snapshot?.codingAttempts.filter((a) => a.lessonId === nextRefId).length ?? 0)
    : 0;

  const latestFailedGateAttempt =
    nextAssess && nextRefId && !completedRefs?.has(nextRefId)
      ? (snapshot?.eligibleAssessmentHistory ?? [])
          .filter((r) => r.assessmentId === nextRefId && !r.passed)
          .sort((a, b) => b.completedAt.localeCompare(a.completedAt))[0]
      : undefined;

  const hasAnyProgress = Boolean(
    snapshot &&
      ((completedRefs?.size ?? 0) > 0 ||
        progressList.some((p) => p.masteryState !== 'NOT_STARTED' || p.completedReading) ||
        snapshot.codingAttempts.length > 0),
  );

  const hiatusInfo = snapshot
    ? computeReturningHiatusInfo([
        ...snapshot.studySessions.map((s) => s.completedAt),
        ...snapshot.codingAttempts.map((a) => a.createdAt),
        ...snapshot.assessmentResults.map((r) => r.completedAt),
      ])
    : null;

  // State-honest CTA text
  const nextHref = nextRefId
    ? blockedUnlockId && !schedule.nextRecommendedRefId
      ? getCurriculumActivityHref(nextRefId)
      : resolveScheduledActivityHref(nextRefId)
    : '/roadmap';

  const primaryActionLabel = !nextRefId
    ? 'Xem tổng kết lộ trình'
    : latestFailedGateAttempt
      ? `Ôn & Thi lại cổng Mastery (gần nhất: ${Math.round(latestFailedGateAttempt.score * 100)}%)`
      : nextLessonProgress?.masteryState === 'LEARNING' && nextAttemptsCount === 0
        ? 'Mở lại bài (đã đọc lý thuyết)'
        : nextLessonProgress &&
            (nextLessonProgress.masteryState !== 'NOT_STARTED' || nextAttemptsCount > 0)
          ? 'Mở lại bài đang luyện'
          : hasAnyProgress
            ? 'Bắt đầu bài kế tiếp'
            : 'Bắt đầu bài đầu tiên';

  const activeWeekRequiredRefs = Array.from(
    new Set(
      (activeWeek?.activities ?? [])
        .filter((a) => a.kind !== 'review' && a.kind !== 'practice-drill')
        .map((a) => stripActivityPartSuffix(a.refId)),
    ),
  );
  const activeWeekCompletedCount = activeWeekRequiredRefs.filter((refId) =>
    completedRefs?.has(refId),
  ).length;
  const activeWeekAllDone =
    Boolean(snapshot) &&
    activeWeekRequiredRefs.length > 0 &&
    activeWeekCompletedCount === activeWeekRequiredRefs.length;

  // Mascot strictly reflects real engine state
  const salamanderPose: SalamanderPose =
    !nextRefId || activeWeekAllDone ? 'stamp' : hasAnyProgress ? 'resume' : 'start';
  const salamanderCaption =
    salamanderPose === 'stamp'
      ? 'Đã nghiệm thu chặng hiện tại'
      : salamanderPose === 'resume'
        ? `Tuần ${activeWeek?.week ?? 1} · ${activeWeekCompletedCount}/${activeWeekRequiredRefs.length} mục hoàn tất`
        : 'Sổ kỹ thuật sẵn sàng';

  const risk = profile?.diagnosticResult?.aiDependencyRisk;
  const riskLabel = risk && { LOW: 'Thấp', MEDIUM: 'Trung bình', HIGH: 'Cao' }[risk];

  const handleQuickSwitchPath = (nextPath: LearningPath) => {
    void updateUserProfile({ learningPath: nextPath }).catch(() => undefined);
  };

  return (
    <div className="study-dashboard">
      <header className="study-page-heading">
        <div>
          <h1>Bàn học</h1>
          <p>
            {profile?.displayName ? `${profile.displayName} · ` : ''}
            {LEARNING_PATH_META_VI[activeLearningPath].titleVi}:{' '}
            {LEARNING_PATH_META_VI[activeLearningPath].summaryVi}.
          </p>
        </div>
        {snapshot && activeWeek && (
          <span className="font-mono text-xs tabular-nums" style={{ color: 'var(--text-muted)' }}>
            {LEARNING_PATH_META_VI[activeLearningPath].badgeVi} · Tuần {activeWeek.week}/
            {schedule.weeks.length} · Trần {schedule.weeklyCeilingMinutes} phút/tuần
          </span>
        )}
      </header>

      <div className="study-dashboard-layout">
        <div className="study-main-column">
          {/* Returning-after-hiatus catch-up banner (ISS-03-010) */}
          {snapshot &&
            hiatusInfo?.isReturningAfterHiatus &&
            sm2Backlog.totalOverdueCount > 0 && (
              <section
                aria-label="Gợi ý bắt nhịp lại sau kỳ nghỉ"
                className="surface-card p-4 flex flex-wrap items-center justify-between gap-3 text-xs"
                style={{
                  borderColor: 'var(--warning)',
                  backgroundColor: 'var(--warning-soft)',
                }}
              >
                <div className="space-y-0.5 max-w-2xl">
                  <div className="font-semibold text-sm" style={{ color: 'var(--text-primary)' }}>
                    Chào mừng bạn quay lại sau {hiatusInfo.daysSinceLastActivity} ngày tạm nghỉ!
                  </div>
                  <p className="m-0 leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                    Bạn đang có <strong>{sm2Backlog.totalOverdueCount}</strong> thẻ SM-2 đến hạn ôn
                    lại. Hãy dành ~10–15 phút xử lý đợt ưu tiên{' '}
                    <strong>{sm2Backlog.dueTodayBatch.length} thẻ hôm nay</strong> để củng cố trí
                    nhớ trước khi học bài mới.
                  </p>
                </div>
                <Link href="/notes" prefetch={false} className="btn-primary text-xs no-underline">
                  <RotateCcw size={14} strokeWidth={1.5} aria-hidden="true" />
                  <span>Ôn {sm2Backlog.dueTodayBatch.length} thẻ SM-2 trước</span>
                </Link>
              </section>
            )}

          {/* First-time learner welcome & non-redirect quick setup banner (ISS-02-001 & TRAP-07-A) */}
          {snapshot && !profile?.onboardingCompleted && !hasAnyProgress && (
            <section
              aria-label="Thiết lập nhanh cho người học mới"
              className="surface-card p-4 space-y-2.5 text-xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="font-semibold text-sm" style={{ color: 'var(--text-primary)' }}>
                  Bắt đầu lần đầu trên trình duyệt này — Tùy chỉnh nhanh lộ trình của bạn
                </div>
                <Link href="/onboarding" prefetch={false} className="study-inline-link">
                  <Compass size={14} strokeWidth={1.5} aria-hidden="true" />
                  <span>Thiết lập quỹ phút &amp; làm Chẩn đoán (~25–30p)</span>
                </Link>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span style={{ color: 'var(--text-secondary)' }}>
                  Chọn hướng học chính (giữ nguyên tiến độ nền tảng chung khi đổi qua lại):
                </span>
                <div className="flex flex-wrap gap-1.5" role="group" aria-label="Chọn nhanh hướng học">
                  {(['AI_ENGINEER', 'DATA_ANALYST'] as const).map((pathKey) => {
                    const selected = activeLearningPath === pathKey;
                    return (
                      <button
                        key={pathKey}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => handleQuickSwitchPath(pathKey)}
                        className={selected ? 'btn-primary text-xs' : 'btn-secondary text-xs'}
                      >
                        {LEARNING_PATH_META_VI[pathKey].titleVi}
                      </button>
                    );
                  })}
                </div>
              </div>
            </section>
          )}

          {/* Focal Point: Current Learning Sheet with Signature Terracotta Page-Fold */}
          <section
            className="study-notebook-sheet page-fold-corner"
            aria-label="Việc học tiếp theo"
            aria-busy={!snapshot && !storageError}
          >
            {storageError ? (
              <p role="alert" className="m-0 text-sm" style={{ color: 'var(--danger)' }}>
                Chưa đọc được tiến độ từ bộ nhớ trình duyệt. Hãy tải lại trang để thử lại.
              </p>
            ) : !snapshot ? (
              <div className="space-y-3 py-1">
                <p role="status" className="m-0 text-sm" style={{ color: 'var(--text-secondary)' }}>
                  Đang tải tiến độ học tập từ IndexedDB…
                </p>
                <div className="skeleton-block" style={{ inlineSize: '38%', blockSize: '0.875rem' }} />
                <div className="skeleton-block" style={{ inlineSize: '74%', blockSize: '1.625rem' }} />
                <div className="skeleton-block" style={{ inlineSize: '52%', blockSize: '2.25rem' }} />
              </div>
            ) : (
              <div className="study-notebook-inner">
                <div className="study-resume-content">
                  <div className="study-resume-status-row">
                    <PageFoldBadge label={hasAnyProgress ? 'Đang học' : 'Chặng mở đầu'} />
                    {nextPhase && <span>{nextPhase.titleVi}</span>}
                    {nextLessonProgress && nextLessonProgress.masteryState !== 'NOT_STARTED' && (
                      <span className="font-mono text-xs">
                        Trạng thái: {nextLessonProgress.masteryState}
                      </span>
                    )}
                    {latestFailedGateAttempt && (
                      <span className="font-mono text-xs" style={{ color: 'var(--warning)' }}>
                        Lần thi gần nhất: {Math.round(latestFailedGateAttempt.score * 100)}% (Chưa đạt)
                      </span>
                    )}
                  </div>

                  {nextRefId ? (
                    <Link href={nextHref} prefetch={false} className="study-resume-link">
                      <span className="study-resume-eyebrow">
                        <BookOpen size={15} strokeWidth={1.5} aria-hidden="true" /> Học tiếp:
                      </span>
                      <strong>{nextLabel}</strong>
                    </Link>
                  ) : (
                    <Link href="/roadmap" prefetch={false} className="study-resume-link">
                      <span className="study-resume-eyebrow">
                        <BookOpen size={15} strokeWidth={1.5} aria-hidden="true" /> Lộ trình hoàn tất
                      </span>
                      <strong>Xem toàn bộ tiến độ lộ trình</strong>
                    </Link>
                  )}

                  <p className="study-resume-desc">
                    {!nextRefId
                      ? 'Bạn đã hoàn thành toàn bộ các mục bắt buộc trong lịch học thích ứng.'
                      : latestFailedGateAttempt
                        ? `Lần nộp cổng gần nhất đạt ${Math.round(latestFailedGateAttempt.score * 100)}% (chưa tới ngưỡng qua cổng). Hãy xem lại các bài liên quan câu sai rồi thi lại để mở khóa chặng tiếp theo.`
                        : nextAssess
                          ? 'Bài kiểm tra cổng Mastery ở chế độ Exam Mode (khóa toàn bộ gợi ý L1–L6 trong ứng dụng).'
                          : nextProj
                            ? 'Dự án thực chiến rèn kỹ năng tự tổ chức mã nguồn và kiểm thử biên lai cục bộ.'
                            : nextLessonProgress?.completedReading && nextAttemptsCount === 0
                              ? 'Bạn đã đánh dấu đọc xong lý thuyết. Hoàn thành các bài tập bắt buộc L1–L5 để chuyển sang trạng thái PRACTICED.'
                              : 'Đọc lý thuyết kèm ví dụ đối chiếu C++ → Python, sau đó tự giải bài tập L1–L5 ngay trên trình duyệt.'}
                  </p>

                  <div className="study-resume-actions">
                    <Link href={nextHref} prefetch={false} className="btn-primary">
                      <span>{primaryActionLabel}</span>
                      <ArrowRight size={15} strokeWidth={1.5} aria-hidden="true" />
                    </Link>
                    {nextActivity && (
                      <div className="study-resume-meta">
                        <span>
                          <Clock size={14} strokeWidth={1.5} aria-hidden="true" />
                          ~{nextActivity.minutes} phút
                        </span>
                        <span>Tuần {activeWeek?.week ?? 1}</span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="study-salamander-slot">
                  <SalamanderIllustration
                    pose={salamanderPose}
                    widthPx={148}
                    priority
                  />
                  <span className="study-salamander-caption">{salamanderCaption}</span>
                </div>
              </div>
            )}
          </section>

          {/* Weekly Schedule Straight-Column List */}
          <section className="study-week" aria-labelledby="study-week-title">
            <header className="study-section-heading">
              <div>
                <h2 id="study-week-title">Kế hoạch tuần {activeWeek?.week ?? 1}</h2>
                {snapshot && activeWeek && (
                  <p>{activeWeek.titleVi.replace(/^Tuần \d+(?: \([^)]*\))?:\s*/, '')}</p>
                )}
              </div>
              <Link href="/roadmap" prefetch={false} className="study-inline-link">
                Toàn bộ lộ trình <ArrowUpRight size={14} strokeWidth={1.5} aria-hidden="true" />
              </Link>
            </header>

            {!snapshot && !storageError ? (
              <div className="surface-card p-4 space-y-2.5" aria-hidden="true">
                <div className="skeleton-block" style={{ inlineSize: '100%', blockSize: '2rem' }} />
                <div className="skeleton-block" style={{ inlineSize: '100%', blockSize: '2rem' }} />
                <div className="skeleton-block" style={{ inlineSize: '100%', blockSize: '2rem' }} />
              </div>
            ) : (
              <ol className="study-activity-list">
                {(activeWeek?.activities ?? []).map((activity) => {
                  const baseId = stripActivityPartSuffix(activity.refId);
                  const current = Boolean(nextRefId && baseId === nextRefId && activity === nextActivity);
                  const completed = Boolean(completedRefs?.has(baseId));
                  const href = resolveScheduledActivityHref(baseId, activity.kind);
                  const cleanTitle = formatScheduledActivityTitle(activity.titleVi, activity.refId);
                  const rowStatus = completed
                    ? 'Đã xong'
                    : current
                      ? 'Hiện tại'
                      : activity.kind === 'review'
                        ? 'Ôn tập SM-2'
                        : activity.kind === 'practice-drill'
                          ? 'Bài bù / Tăng cường'
                          : 'Sắp tới';

                  return (
                    <li
                      key={activity.refId}
                      data-current={current || undefined}
                      data-completed={completed || undefined}
                    >
                      <Link href={href} prefetch={false} className="study-activity-link">
                        <span className="study-activity-icon">
                          {completed ? (
                            <Check size={15} strokeWidth={1.75} aria-hidden="true" />
                          ) : activity.kind === 'review' ? (
                            <RotateCcw size={15} strokeWidth={1.5} aria-hidden="true" />
                          ) : current ? (
                            <ArrowRight size={15} strokeWidth={1.75} aria-hidden="true" />
                          ) : (
                            <BookOpen size={15} strokeWidth={1.5} aria-hidden="true" />
                          )}
                        </span>
                        <span className="study-activity-name">
                          {completed && <span className="sr-only">Hoàn thành. </span>}
                          {current && <span className="sr-only">Việc tiếp theo. </span>}
                          {cleanTitle}
                        </span>
                        <span className="study-activity-status">{rowStatus}</span>
                        <span className="study-activity-duration">{activity.minutes} phút</span>
                      </Link>
                    </li>
                  );
                })}
              </ol>
            )}
          </section>
        </div>

        {/* 280px Right Ledger: Weekly Budget, Honest Mastery Counts, SM-2 Queue, Career Target */}
        <aside className="study-sidebar" aria-label="Tóm tắt học tập">
          <section className="study-side-section">
            <h2>Ngân sách tuần {activeWeek?.week ?? 1}</h2>
            {!snapshot ? (
              <div className="space-y-2 py-1" aria-hidden="true">
                <div className="skeleton-block" style={{ inlineSize: '65%', blockSize: '1.375rem' }} />
                <div className="skeleton-block" style={{ inlineSize: '100%', blockSize: '0.5rem' }} />
              </div>
            ) : (
              <>
                <p className="study-budget-value">
                  <strong>{activeWeek?.totalMinutes ?? 0}</strong>
                  <span> / {schedule.weeklyCeilingMinutes} phút đã xếp lịch</span>
                </p>
                <meter
                  aria-label="Thời gian đã lên lịch trong tuần"
                  min={0}
                  max={schedule.weeklyCeilingMinutes}
                  value={activeWeek?.totalMinutes ?? 0}
                />
                <p className="study-muted">
                  Trong đó {activeWeek?.reviewMinutes ?? 0} phút dành cho ôn tập định kỳ.
                </p>
              </>
            )}
          </section>

          <section className="study-side-section">
            <h2>Tiến độ Mastery</h2>
            {!snapshot ? (
              <div className="skeleton-block" style={{ inlineSize: '70%', blockSize: '1.375rem' }} />
            ) : (
              <>
                <p className="study-mastery-value">
                  <strong>{masteredCount}</strong> đạt Mastered
                </p>
                {reviewNeededCount > 0 && (
                  <p className="study-muted tabular-nums" style={{ color: 'var(--warning)' }}>
                    <strong>+{reviewNeededCount}</strong> cần ôn tập định kỳ SM-2 (
                    <Link href="/notes" prefetch={false} className="underline">
                      ôn ngay
                    </Link>
                    )
                  </p>
                )}
                <p className="study-muted">
                  {practicedCount} đã thực hành · {learningCount} đang đọc / {GRAPH_LESSONS.length} bài hoạt động
                </p>
                {riskLabel ? (
                  <p className="study-muted">
                    Rủi ro lệ thuộc AI: <strong>{riskLabel}</strong>. {milestoneGateLabelVi} dự kiến tuần{' '}
                    {milestoneGateWeek ?? schedule.coreWeeksCount}.
                  </p>
                ) : nextRefId !== 'assess-diag-00' ? (
                  <Link href="/onboarding" prefetch={false} className="study-inline-link">
                    <CircleHelp size={15} strokeWidth={1.5} aria-hidden="true" /> Làm chẩn đoán đầu vào
                  </Link>
                ) : null}
              </>
            )}
          </section>

          <section className="study-side-section">
            <h2>Ôn tập hôm nay</h2>
            <p className="study-muted">
              {!snapshot
                ? 'Đang kiểm tra hàng đợi SM-2…'
                : sm2Backlog.totalOverdueCount > 0
                  ? sm2Backlog.deferredBacklog.length > 0
                    ? `Đợt ôn hôm nay: ${sm2Backlog.dueTodayBatch.length} thẻ ưu tiên (tổng đến hạn: ${sm2Backlog.totalOverdueCount} thẻ · ${sm2Backlog.deferredBacklog.length} thẻ chờ đợt sau)`
                    : `Đợt ôn hôm nay: ${sm2Backlog.dueTodayBatch.length} thẻ đến hạn cần ôn`
                  : 'Chưa có thẻ ôn tập đến hạn'}
            </p>
            <Link href="/notes" prefetch={false} className="study-inline-link">
              Mở sổ ôn tập SM-2 <ArrowUpRight size={14} strokeWidth={1.5} aria-hidden="true" />
            </Link>
          </section>

          <section className="study-side-section">
            <h2 className="inline-flex items-center gap-1.5">
              <Target size={15} strokeWidth={1.5} aria-hidden="true" /> Mục tiêu nghề nghiệp
            </h2>
            <p className="study-career-title">{activeVi?.roleTitleVi ?? activeCareer?.role_title}</p>
            <div className="flex flex-col gap-0.5 pt-0.5">
              <Link href="/career" prefetch={false} className="study-inline-link">
                Ma trận kỹ năng &amp; CV <ArrowUpRight size={14} strokeWidth={1.5} aria-hidden="true" />
              </Link>
              <Link href="/playground" prefetch={false} className="study-inline-link">
                <Code2 size={14} strokeWidth={1.5} aria-hidden="true" /> Mở Python Playground
              </Link>
              <Link href="/labs" prefetch={false} className="study-inline-link">
                <FlaskConical size={14} strokeWidth={1.5} aria-hidden="true" /> Phòng thí nghiệm AI
              </Link>
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}
