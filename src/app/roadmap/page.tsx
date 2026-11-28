'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Clock } from 'lucide-react';
import { db, ensureInitializedStorage } from '@/lib/storage/db';
import type { LessonProgress, UserProfile } from '@/types/domain';
import { PHASES } from '@/lib/content/curriculum';
import { buildAdaptiveSchedule } from '@/lib/scheduling/planner';

const KIND_LABEL_VI: Record<string, string> = {
  lesson: 'Bài học',
  assessment: 'Kiểm tra',
  'mini-project': 'Mini-Project',
  'portfolio-project': 'Portfolio',
  'research-extension': 'Nghiên cứu',
  'practice-drill': 'Tăng cường',
  review: 'Ôn tập',
};

export default function RoadmapPage() {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [progress, setProgress] = useState<LessonProgress[]>([]);
  const [extraDone, setExtraDone] = useState<string[]>([]);

  useEffect(() => {
    let active = true;
    void Promise.all([
      ensureInitializedStorage(),
      db.lessonProgress.toArray(),
      db.assessmentResults.toArray(),
      db.completedProjects.toArray(),
    ]).then(([{ profile: p }, lp, assessRes, projRes]) => {
      if (!active) return;
      setProfile(p);
      setProgress(lp);
      setExtraDone([
        ...(p.diagnosticResult ? ['assess-diag-00'] : []),
        ...assessRes.filter((r) => r.passed).map((r) => r.assessmentId),
        ...projRes.map((pr) => pr.id),
      ]);
    });
    return () => {
      active = false;
    };
  }, []);

  const completedSet = new Set([
    ...progress
      .filter((p) => p.masteryState === 'MASTERED' || p.masteryState === 'PRACTICED')
      .map((p) => p.lessonId),
    ...extraDone,
  ]);

  const adaptive = buildAdaptiveSchedule({
    diagnostic: profile?.diagnosticResult ?? null,
    weeklyBudgetMinutes: profile?.weeklyBudgetMinutes ?? 420,
    completedRefIds: completedSet,
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight m-0">
          Lộ trình học thích ứng ({adaptive.coreWeeksCount} tuần cốt lõi + Phần mở rộng)
        </h1>
        <p className="text-sm mt-1 m-0" style={{ color: 'var(--text-secondary)' }}>
          12 tuần đầu cốt lõi (4.720 phút &lt;= 5.040 phút trần) bao phủ Phase 0–6, Mini-Project
          1–5, Portfolio Project 1 (Image Classifier — chia mượt giữa Tuần 12 và Tuần 13), Track A DSA 01–06, Track B Tiếng
          Anh 01–12 và bộ đệm ôn tập hằng tuần (&gt;= 30 phút/tuần). Nếu chẩn đoán Phase 0 kích hoạt{' '}
          <strong>Luyện tập tăng cường</strong> ở nhiều lĩnh vực, lộ trình tự giãn mượt sang ~13–14
          tuần mà vẫn giữ trần tối đa &lt;= 420 phút/tuần. Các tuần 13–22 dành cho Phần mở rộng
          Hướng nghiệp &amp; Nghiên cứu (Phase 7–11).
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
                  Phân đoạn: {week.segment === 'core-12w' ? 'Lộ trình Cốt lõi' : 'Mở rộng Hướng nghiệp'} ·{' '}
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
                const href =
                  act.kind === 'lesson'
                    ? `/learn/${baseRefId}`
                    : act.kind === 'assessment'
                      ? `/assessments/${baseRefId}`
                      : act.kind.includes('project')
                        ? `/projects/${baseRefId}`
                        : '/practice';
                const done = completedSet.has(baseRefId);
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
                        {done ? '[XONG]' : `[${KIND_LABEL_VI[act.kind] ?? act.kind}]`}
                      </span>
                      {act.kind === 'review' || act.kind === 'practice-drill' ? (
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
