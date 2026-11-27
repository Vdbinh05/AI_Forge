'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Clock } from 'lucide-react';
import { db, ensureInitializedStorage } from '@/lib/storage/db';
import type { LessonProgress, UserProfile } from '@/types/domain';
import { PHASES, WEEKLY_PLAN } from '@/lib/content/curriculum';
import { buildAdaptiveSchedule } from '@/lib/scheduling/planner';

export default function RoadmapPage() {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [progress, setProgress] = useState<LessonProgress[]>([]);

  useEffect(() => {
    void Promise.all([ensureInitializedStorage(), db.lessonProgress.toArray()]).then(
      ([{ profile: p }, lp]) => {
        setProfile(p);
        setProgress(lp);
      },
    );
  }, []);

  const completedSet = new Set(
    progress
      .filter((p) => p.masteryState === 'MASTERED' || p.masteryState === 'PRACTICED')
      .map((p) => p.lessonId),
  );

  const adaptive = buildAdaptiveSchedule({
    diagnostic: profile?.diagnosticResult ?? null,
    weeklyBudgetMinutes: profile?.weeklyBudgetMinutes ?? 420,
    completedRefIds: completedSet,
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight m-0">
          Lộ trình học thích ứng ({adaptive.coreWeeksCount} tuần Core + Extension)
        </h1>
        <p className="text-sm mt-1 m-0" style={{ color: 'var(--text-secondary)' }}>
          {WEEKLY_PLAN.honestScopeDisclosure}
        </p>
      </div>

      {/* Phase overview bar */}
      <section className="surface-card p-4 space-y-3">
        <h2 className="text-base font-semibold m-0">11 Phase + 2 Track Song song</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {PHASES.map((phase) => (
            <div key={phase.id} className="surface-subtle p-3 text-xs space-y-1">
              <div className="font-semibold" style={{ color: 'var(--text-primary)' }}>
                {phase.titleVi}
              </div>
              <div style={{ color: 'var(--text-muted)' }}>
                {phase.scope === 'core-12w'
                  ? 'Core Path'
                  : phase.scope === 'parallel-track'
                    ? 'Track song song'
                    : 'Mở rộng sau Tuần 12'}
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
                  Phân đoạn: {week.segment === 'core-12w' ? 'Core Path' : 'Mở rộng Hướng nghiệp'} ·{' '}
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
                const href =
                  act.kind === 'lesson'
                    ? `/learn/${act.refId}`
                    : act.kind === 'assessment'
                      ? `/assessments/${act.refId}`
                      : act.kind.includes('project')
                        ? `/projects/${act.refId}`
                        : '/practice';
                const done = completedSet.has(act.refId);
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
                        {done ? '[XONG]' : `[${act.kind}]`}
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
