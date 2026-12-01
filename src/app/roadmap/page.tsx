'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { liveQuery } from 'dexie';
import { Clock } from 'lucide-react';
import { readCurriculumProgress } from '@/lib/storage/curriculumProgress';
import { PHASES, WEEKLY_PLAN } from '@/lib/content/curriculum';
import { getCurriculumActivityHref, getMissingPrerequisites } from '@/lib/curriculum/prerequisites';
import { buildAdaptiveSchedule } from '@/lib/scheduling/planner';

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

  useEffect(() => {
    const subscription = liveQuery(readCurriculumProgress).subscribe(setProgress);
    return () => subscription.unsubscribe();
  }, []);

  const completedSet = progress?.completedRefIds ?? new Set<string>();
  const profile = progress?.profile;

  const adaptive = buildAdaptiveSchedule({
    diagnostic: profile?.diagnosticResult ?? null,
    weeklyBudgetMinutes: profile?.weeklyBudgetMinutes ?? 420,
    completedRefIds: completedSet,
    quickReviewCredit: progress?.quickReviewCredit,
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight m-0">
          Lộ trình học thích ứng ({adaptive.coreWeeksCount} tuần cốt lõi + Phần mở rộng)
        </h1>
        <p className="text-sm mt-1 m-0" style={{ color: 'var(--text-secondary)' }}>
          Lịch chuẩn dành {WEEKLY_PLAN.core12WeekPlannedMinutes.toLocaleString('vi-VN')} phút trong
          12 tuần đầu. Tuần 13 hoàn tất Image Classifier rồi mở cổng Computer Vision. Phần mở rộng
          hướng nghiệp và nghiên cứu tiếp tục đến tuần {WEEKLY_PLAN.totalWeeks}. Lịch cá nhân có thể
          dài hơn tùy kết quả chẩn đoán và quỹ thời gian mỗi tuần.
        </p>
      </div>

      {/* Phase overview bar */}
      <section className="surface-card p-4 space-y-3">
        <h2 className="text-base font-semibold m-0">11 Giai đoạn (Phase) + 2 Track Song song</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {PHASES.map((phase) => (
            <div key={phase.id} className="surface-subtle p-3 text-xs space-y-1">
              <div className="font-semibold" style={{ color: 'var(--text-primary)' }}>
                {phase.titleVi}
              </div>
              <div style={{ color: 'var(--text-muted)' }}>
                {phase.scope === 'core-12w'
                  ? 'Lộ trình Cốt lõi 12+ tuần'
                  : phase.scope === 'parallel-track'
                    ? 'Track học song song'
                    : 'Phần mở rộng sau Tuần 12'}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Weekly cards */}
      <div className="space-y-4">
        {adaptive.weeks.map((week) => (
          <section key={week.week} className="surface-card p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-2.5" style={{ borderColor: 'var(--border-hairline)' }}>
              <div>
                <h2 className="text-base font-semibold m-0">{week.titleVi}</h2>
                <div className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
                  Phân đoạn: {week.segment === 'core-12w' ? 'Lộ trình Cốt lõi'
                    : week.activities.some((activity) => activity.refId.split('__part')[0] === 'assess-p06-mastery')
                      ? 'Hoàn tất Computer Vision và chuyển sang hướng nghiệp'
                      : 'Mở rộng Hướng nghiệp'} ·{' '}
                  {week.focusPhase}
                </div>
              </div>
              <div className="text-xs tabular-nums font-mono text-right">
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
            </div>

            {week.adaptationNotesVi.length > 0 && (
              <div className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                {week.adaptationNotesVi.join(' ')}
              </div>
            )}

            <div className="divide-y" style={{ borderColor: 'var(--border-hairline)' }}>
              {week.activities.map((act) => {
                const baseRefId = act.refId.split('__part')[0] ?? act.refId;
                const href = getCurriculumActivityHref(baseRefId);
                const done = completedSet.has(baseRefId);
                const preview = progress && !done && baseRefId !== 'assess-diag-00' &&
                  getMissingPrerequisites(baseRefId, completedSet).length > 0;
                return (
                  <div
                    key={`${week.week}-${act.refId}`}
                    className="py-2 flex items-center justify-between gap-3 text-sm"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="text-xs font-mono shrink-0"
                        style={{ color: done ? 'var(--success)' : 'var(--text-muted)' }}
                      >
                        {done ? '[XONG]' : preview ? '[Xem trước]' : `[${KIND_LABEL_VI[act.kind] ?? act.kind}]`}
                      </span>
                      {act.kind === 'review' ? (
                        <span>{act.titleVi}</span>
                      ) : (
                        <Link href={href} className="font-medium no-underline hover:underline truncate">
                          {act.titleVi}
                        </Link>
                      )}
                    </div>
                    <span
                      className="text-xs tabular-nums shrink-0 inline-flex items-center gap-1"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      <Clock size={12} aria-hidden="true" />
                      {act.minutes}p
                    </span>
                  </div>
                );
              })}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
