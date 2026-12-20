'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowDownRight, Check, ChevronDown, Clock, Compass } from 'lucide-react';
import type { LearningPath } from '@/types/domain';
import {
  ensureInitializedStorage,
  subscribeLiveQueryWhenVisible,
  updateUserProfile,
} from '@/lib/storage/db';
import { readCurriculumProgress } from '@/lib/storage/curriculumProgress';
import {
  GRAPH_ASSESSMENTS,
  GRAPH_LESSONS,
  GRAPH_PROJECTS,
  PHASES,
} from '@/lib/content/curriculum';
import { getMissingPrerequisites } from '@/lib/curriculum/prerequisites';
import { resolveActiveLearningPath } from '@/lib/scheduling/planner';
import {
  LEARNING_PATH_META_VI,
  buildScheduleFromSnapshot,
  formatScheduledActivityTitle,
  resolveScheduledActivityHref,
  stripActivityPartSuffix,
} from '@/components/adaptiveScheduleUi';
import { PageFoldBadge, SalamanderIllustration } from '@/components/ForgeMotifs';

const KIND_LABEL_VI: Record<string, string> = {
  lesson: 'Bài học',
  assessment: 'Kiểm tra',
  project: 'Dự án',
  'mini-project': 'Mini-Project',
  'portfolio-project': 'Portfolio',
  'research-extension': 'Nghiên cứu',
  'practice-drill': 'Tăng cường',
  review: 'Ôn tập',
};

export default function RoadmapPage() {
  const [progress, setProgress] = useState<Awaited<ReturnType<typeof readCurriculumProgress>>>();
  const [focusCurrentOnly, setFocusCurrentOnly] = useState(false);
  const [pathNotice, setPathNotice] = useState('');

  useEffect(() => {
    let active = true;
    const subscription = ensureInitializedStorage()
      .then(() => {
        if (!active) return;
        return subscribeLiveQueryWhenVisible(readCurriculumProgress, {
          next: (snap) => {
            if (active) setProgress(snap);
          },
        });
      })
      .catch(() => {});
    return () => {
      active = false;
      void subscription.then((sub) => sub?.unsubscribe());
    };
  }, []);

  const completedSet = progress?.completedRefIds ?? new Set<string>();
  const profile = progress?.profile;

  const latestFailedGateById = new Map<string, number>();
  for (const r of [...(progress?.eligibleAssessmentHistory ?? [])].sort((a, b) =>
    a.completedAt.localeCompare(b.completedAt),
  )) {
    if (!r.passed && !completedSet.has(r.assessmentId)) {
      latestFailedGateById.set(r.assessmentId, Math.round(r.score * 100));
    }
  }

  const adaptive = buildScheduleFromSnapshot({
    profile,
    completedRefIds: completedSet,
    quickReviewCredit: progress?.quickReviewCredit,
  });

  const activePath: LearningPath =
    adaptive.learningPath ??
    resolveActiveLearningPath({
      learningPath: profile?.learningPath,
      activeCareerTargetId: profile?.activeCareerTargetId,
    });

  const handleSelectLearningPath = async (nextPath: LearningPath) => {
    const beforePath = activePath;
    const updated = await updateUserProfile({ learningPath: nextPath });
    const afterPath = resolveActiveLearningPath(updated);
    if (afterPath !== beforePath) {
      setPathNotice(LEARNING_PATH_META_VI[afterPath].switchNoticeVi);
    }
  };

  const handleToggleOptionalExtensions = async (checked: boolean) => {
    await updateUserProfile({ includeOptionalExtensions: checked });
    setPathNotice(
      checked
        ? 'Đã bật xếp thêm 2 bài AI mở rộng tự chọn (lesson-p08-09 & lesson-p08-10) vào lịch Kỹ sư AI.'
        : 'Đã tắt học phần AI mở rộng tự chọn trong lịch tuần (vẫn mở học tự do trong Kho bài học).',
    );
  };

  const nextRefId = adaptive.nextRecommendedRefId;
  const activeWeekNum =
    adaptive.weeks.find((w) =>
      w.activities.some((a) => stripActivityPartSuffix(a.refId) === nextRefId),
    )?.week ?? adaptive.weeks[0]?.week ?? 1;

  const firstCurrentActivityRef = adaptive.weeks
    .flatMap((w) => w.activities)
    .find((a) => stripActivityPartSuffix(a.refId) === nextRefId)?.refId;

  const jumpToCurrentWeek = () => {
    const el = document.getElementById(`roadmap-week-${activeWeekNum}`);
    if (!el) return;
    const reduced = Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
    el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
  };

  const corePlannedMinutes = adaptive.weeks
    .filter((w) => w.segment === 'core-12w')
    .reduce((sum, w) => sum + w.totalMinutes, 0);
  const totalPlannedMinutes = adaptive.weeks.reduce((sum, w) => sum + w.totalMinutes, 0);
  const cvGateWeek = adaptive.weeks.findLast((w) =>
    w.activities.some((a) => stripActivityPartSuffix(a.refId) === 'assess-p06-mastery'),
  )?.week;
  const daGateWeek = adaptive.weeks.findLast((w) =>
    w.activities.some((a) => stripActivityPartSuffix(a.refId) === 'assess-da-mastery'),
  )?.week;

  const mainPhaseCount = PHASES.filter((p) => !p.id.startsWith('track-')).length;
  const trackPhaseCount = PHASES.filter((p) => p.id.startsWith('track-')).length;
  const extensionWeeksCount = Math.max(0, adaptive.totalWeeksCount - adaptive.coreWeeksCount);

  return (
    <div className="space-y-6">
      {/* Header with Salamander vignette, dynamic schedule stats & AI/DA path switcher */}
      <header className="surface-card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1.5 max-w-3xl">
            <h1 className="text-2xl font-semibold tracking-tight m-0">
              {activePath === 'DATA_ANALYST'
                ? `Lộ trình học thích ứng — Chuyên viên Phân tích Dữ liệu (${adaptive.totalWeeksCount} tuần)`
                : `Lộ trình học thích ứng — Kỹ sư AI (${adaptive.coreWeeksCount} tuần cốt lõi${
                    extensionWeeksCount > 0 ? ` + ${extensionWeeksCount} tuần mở rộng` : ''
                  })`}
            </h1>
            <p className="text-sm m-0 leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              {activePath === 'DATA_ANALYST' ? (
                <>
                  Lịch Chuyên viên Phân tích Dữ liệu dành{' '}
                  {totalPlannedMinutes.toLocaleString('vi-VN')} phút trong{' '}
                  {adaptive.totalWeeksCount} tuần (trần {adaptive.weeklyCeilingMinutes} phút/tuần):
                  tái sử dụng 100% nền tảng Python, Git, NumPy/Pandas &amp; SQLite chung rồi rẽ sang
                  Track DA (SQL JOIN/CTE/Window, KPI &amp; Star Schema, Funnel/Cohort, Power BI &amp;
                  A/B Testing)
                  {daGateWeek
                    ? `, hoàn tất Portfolio Case E-Commerce và mở cổng Mastery Data Analyst ở tuần ${daGateWeek}`
                    : ''}
                  .
                </>
              ) : (
                <>
                  Lịch hiện tại dành {corePlannedMinutes.toLocaleString('vi-VN')} phút trong{' '}
                  {adaptive.coreWeeksCount} tuần đầu.
                  {cvGateWeek
                    ? ` Tuần ${cvGateWeek} hoàn tất Image Classifier rồi mở cổng Computer Vision.`
                    : ''}{' '}
                  Phần mở rộng hướng nghiệp và nghiên cứu tiếp tục đến tuần{' '}
                  {adaptive.totalWeeksCount} (tổng {totalPlannedMinutes.toLocaleString('vi-VN')}{' '}
                  phút, trần {adaptive.weeklyCeilingMinutes} phút/tuần).
                </>
              )}
            </p>
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button type="button" onClick={jumpToCurrentWeek} className="btn-primary text-xs">
                <ArrowDownRight size={14} strokeWidth={1.5} aria-hidden="true" />
                <span>Về tuần đang học (Tuần {activeWeekNum})</span>
              </button>
              <button
                type="button"
                onClick={() => setFocusCurrentOnly((v) => !v)}
                aria-pressed={focusCurrentOnly}
                className="btn-secondary text-xs"
              >
                {focusCurrentOnly ? 'Mở tất cả các tuần' : 'Thu gọn tuần đã qua / sắp tới'}
              </button>
              {!profile?.diagnosticResult && (
                <Link href="/onboarding" className="btn-secondary text-xs no-underline">
                  <Compass size={14} strokeWidth={1.5} aria-hidden="true" />
                  <span>Cá nhân hóa bằng Chẩn đoán</span>
                </Link>
              )}
              <Link
                href="/onboarding#math-micro-check"
                className="btn-secondary text-xs no-underline"
              >
                <span>Kiểm tra nhanh Toán 3 chặng (Tự chọn)</span>
              </Link>
            </div>
          </div>

          <div className="hidden md:flex flex-col items-center gap-1 shrink-0">
            <SalamanderIllustration
              pose={!nextRefId ? 'stamp' : completedSet.size > 0 ? 'resume' : 'start'}
              widthPx={104}
              decorative
            />
            <span className="font-mono text-[11px] tabular-nums" style={{ color: 'var(--text-muted)' }}>
              Đã hoàn tất {completedSet.size} mục
            </span>
          </div>
        </div>

        {/* Inline AI_ENGINEER vs DATA_ANALYST Switcher + Optional Extensions Toggle */}
        <div
          className="pt-3 border-t flex flex-wrap items-center justify-between gap-3"
          style={{ borderColor: 'var(--border-hairline)' }}
        >
          <div
            role="group"
            aria-label="Chọn hướng lộ trình học tập"
            className="flex flex-wrap items-center gap-2"
          >
            <span className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
              Nhánh lộ trình:
            </span>
            {(['AI_ENGINEER', 'DATA_ANALYST'] as const).map((pathKey) => {
              const selected = activePath === pathKey;
              return (
                <button
                  key={pathKey}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => void handleSelectLearningPath(pathKey)}
                  className={selected ? 'btn-primary text-xs' : 'btn-secondary text-xs'}
                >
                  {LEARNING_PATH_META_VI[pathKey].titleVi}
                </button>
              );
            })}
          </div>

          {activePath === 'AI_ENGINEER' && (
            <label className="inline-flex items-center gap-2 text-xs cursor-pointer" style={{ color: 'var(--text-secondary)' }}>
              <input
                type="checkbox"
                checked={Boolean(profile?.includeOptionalExtensions)}
                onChange={(e) => void handleToggleOptionalExtensions(e.target.checked)}
              />
              <span>Gộp 2 bài AI mở rộng tự chọn (Agents &amp; LLMOps) vào lịch</span>
            </label>
          )}
        </div>

        {pathNotice && (
          <div
            role="status"
            className="rounded-md border p-3 text-xs leading-relaxed"
            style={{
              backgroundColor: 'var(--success-soft)',
              borderColor: 'var(--success)',
              color: 'var(--text-primary)',
            }}
          >
            {pathNotice}
          </div>
        )}
      </header>

      {/* Collapsible Phase Overview */}
      <details className="surface-card overflow-hidden">
        <summary className="roadmap-week-summary">
          <span className="text-sm font-semibold">
            Bản đồ {mainPhaseCount} Giai đoạn (Phase) + {trackPhaseCount} Track ({GRAPH_LESSONS.length} bài học ·{' '}
            {GRAPH_PROJECTS.length} dự án · {GRAPH_ASSESSMENTS.length} cổng kiểm tra)
          </span>
          <span className="inline-flex items-center gap-1 text-xs" style={{ color: 'var(--text-muted)' }}>
            <span>Ẩn / Hiện tổng quan</span>
            <ChevronDown size={14} strokeWidth={1.5} aria-hidden="true" />
          </span>
        </summary>
        <div
          className="px-4 pb-4 pt-1 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5 border-t"
          style={{ borderColor: 'var(--border-hairline)' }}
        >
          {PHASES.map((phase) => (
            <div key={phase.id} className="surface-subtle p-3 text-xs space-y-1">
              <div className="font-semibold" style={{ color: 'var(--text-primary)' }}>
                {phase.titleVi}
              </div>
              <div style={{ color: 'var(--text-muted)' }}>
                {phase.id === 'track-da'
                  ? 'Nhánh chuyên sâu Phân tích Dữ liệu (Track DA)'
                  : phase.scope === 'core-12w'
                    ? 'Nền tảng & Lộ trình Cốt lõi'
                    : phase.scope === 'parallel-track'
                      ? 'Track học song song'
                      : 'Phần mở rộng Hướng nghiệp & Nghiên cứu'}
              </div>
            </div>
          ))}
        </div>
      </details>

      {/* Vertical Collapsible Week Timeline */}
      <div className="roadmap-timeline">
        {adaptive.weeks.map((week) => {
          const isCurrentWeek = week.week === activeWeekNum;
          const requiredWeekRefs = Array.from(
            new Set(
              week.activities
                .filter((a) => a.kind !== 'review' && a.kind !== 'practice-drill')
                .map((a) => stripActivityPartSuffix(a.refId)),
            ),
          );
          const weekDoneCount = requiredWeekRefs.filter((refId) => completedSet.has(refId)).length;
          const isExpanded = !focusCurrentOnly || isCurrentWeek;

          return (
            <details
              key={`${week.week}-${focusCurrentOnly ? 'focused' : 'all'}`}
              id={`roadmap-week-${week.week}`}
              className={`roadmap-week-card ${isCurrentWeek ? 'page-fold-corner' : ''}`}
              data-current-week={isCurrentWeek || undefined}
              open={isExpanded}
            >
              <summary className="roadmap-week-summary">
                <div className="space-y-0.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-base font-semibold m-0">{week.titleVi}</h2>
                    {isCurrentWeek && <PageFoldBadge label="Tuần hiện tại" />}
                  </div>
                  <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                    Phân đoạn:{' '}
                    {activePath === 'DATA_ANALYST'
                      ? week.focusPhase.includes('track-da')
                        ? 'Chuyên sâu Phân tích Dữ liệu'
                        : 'Nền tảng chung Python & Dữ liệu'
                      : week.segment === 'core-12w'
                        ? 'Lộ trình Cốt lõi'
                        : week.activities.some(
                              (activity) =>
                                stripActivityPartSuffix(activity.refId) === 'assess-p06-mastery',
                            )
                          ? 'Hoàn tất Computer Vision và chuyển sang hướng nghiệp'
                          : 'Mở rộng Hướng nghiệp'}{' '}
                    · {week.focusPhase} · Đã xong {weekDoneCount}/{requiredWeekRefs.length} mục
                  </div>
                </div>

                <div className="text-xs tabular-nums font-mono text-right shrink-0 pr-3">
                  <div
                    className="font-semibold"
                    style={{
                      color:
                        week.totalMinutes <= adaptive.weeklyCeilingMinutes
                          ? 'var(--success)'
                          : 'var(--danger)',
                    }}
                  >
                    {week.totalMinutes} / {adaptive.weeklyCeilingMinutes} phút
                  </div>
                  <div style={{ color: 'var(--text-muted)' }}>
                    Ôn tập: {week.reviewMinutes} phút
                  </div>
                </div>
              </summary>

              <div
                className="px-4 pb-4 pt-2 space-y-2.5 border-t"
                style={{ borderColor: 'var(--border-hairline)' }}
              >
                {week.adaptationNotesVi.length > 0 && (
                  <div
                    className="text-xs rounded-md p-2.5 surface-subtle"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    {week.adaptationNotesVi.join(' ')}
                  </div>
                )}

                <div className="divide-y" style={{ borderColor: 'var(--border-hairline)' }}>
                  {week.activities.map((act) => {
                    const baseRefId = stripActivityPartSuffix(act.refId);
                    const href = resolveScheduledActivityHref(baseRefId, act.kind);
                    const isLocked = Boolean(
                      progress &&
                        baseRefId !== 'assess-diag-00' &&
                        getMissingPrerequisites(baseRefId, completedSet).length > 0,
                    );
                    const done = !isLocked && completedSet.has(baseRefId);
                    const isCurrentItem = act.refId === firstCurrentActivityRef;
                    const cleanTitle = formatScheduledActivityTitle(act.titleVi, act.refId);
                    const failedScorePct =
                      !done && !isLocked ? latestFailedGateById.get(baseRefId) : undefined;

                    return (
                      <div
                        key={`${week.week}-${act.refId}`}
                        className="py-2.5 px-2 -mx-2 rounded flex items-center justify-between gap-3 text-sm"
                        style={{
                          backgroundColor: isCurrentItem ? 'var(--accent-soft)' : undefined,
                        }}
                      >
                        <div className="flex flex-wrap items-center gap-2 min-w-0">
                          <span
                            className="text-xs font-mono shrink-0 inline-flex items-center gap-1"
                            style={{
                              color: done
                                ? 'var(--success)'
                                : isCurrentItem
                                  ? 'var(--accent)'
                                  : 'var(--text-muted)',
                            }}
                          >
                            {done ? (
                              <>
                                <Check size={13} strokeWidth={1.75} aria-hidden="true" />
                                <span>[XONG]</span>
                              </>
                            ) : isLocked ? (
                              '[Xem trước]'
                            ) : (
                              `[${KIND_LABEL_VI[act.kind] ?? act.kind}]`
                            )}
                          </span>

                          <Link
                            href={href}
                            className="font-medium no-underline hover:underline"
                            style={{ color: 'var(--text-primary)' }}
                          >
                            {cleanTitle}
                          </Link>

                          {failedScorePct !== undefined && (
                            <span
                              className="rounded px-1.5 py-0.5 text-[11px] font-medium"
                              style={{
                                backgroundColor: 'var(--warning-soft)',
                                color: 'var(--warning)',
                              }}
                            >
                              Cần thi lại · gần nhất {failedScorePct}%
                            </span>
                          )}

                          {isCurrentItem && <PageFoldBadge label="Đang học" />}
                        </div>

                        <span
                          className="text-xs font-mono tabular-nums shrink-0 inline-flex items-center gap-1"
                          style={{ color: 'var(--text-muted)' }}
                        >
                          <Clock size={12} strokeWidth={1.5} aria-hidden="true" />
                          {act.minutes}p
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </details>
          );
        })}
      </div>
    </div>
  );
}
