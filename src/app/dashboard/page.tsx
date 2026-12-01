'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { liveQuery } from 'dexie';
import { ArrowRight, BookOpen, Compass, Clock, ShieldCheck } from 'lucide-react';
import { db, ensureInitializedStorage } from '@/lib/storage/db';
import { curriculumProgressTables, readCurriculumProgress } from '@/lib/storage/curriculumProgress';
import {
  CAREER_TARGETS,
  GRAPH_ASSESSMENTS,
  GRAPH_LESSONS,
  GRAPH_PROJECTS,
  getLessonNode,
} from '@/lib/content/curriculum';
import { CAREER_TARGET_VI } from '@/lib/content/careerTranslations';
import { getCurriculumActivityHref } from '@/lib/curriculum/prerequisites';
import { buildAdaptiveSchedule } from '@/lib/scheduling/planner';

async function readDashboardProgress() {
  return db.transaction('r', [...curriculumProgressTables, db.reviewSchedules], async () => {
    const [curriculum, reviews] = await Promise.all([
      readCurriculumProgress(),
      db.reviewSchedules.toArray(),
    ]);
    return { ...curriculum, reviews };
  });
}

export default function DashboardPage() {
  const [snapshot, setSnapshot] = useState<Awaited<ReturnType<typeof readDashboardProgress>>>();
  const [storageError, setStorageError] = useState(false);

  useEffect(() => {
    let active = true;
    const subscription = ensureInitializedStorage().then(() => {
      if (!active) return;
      return liveQuery(readDashboardProgress).subscribe({
        next: setSnapshot,
        error: () => setStorageError(true),
      });
    }).catch(() => {
      if (active) setStorageError(true);
    });
    return () => {
      active = false;
      void subscription.then((current) => current?.unsubscribe());
    };
  }, []);

  const profile = snapshot?.profile;
  const progressList = snapshot?.officialLessonProgress ?? [];
  const nowIso = new Date().toISOString();
  const dueReviews = snapshot?.reviews.filter((review) => review.dueAt <= nowIso) ?? [];
  const schedule = buildAdaptiveSchedule({
    diagnostic: profile?.diagnosticResult ?? null,
    weeklyBudgetMinutes: profile?.weeklyBudgetMinutes ?? 420,
    completedRefIds: snapshot?.completedRefIds,
    quickReviewCredit: snapshot?.quickReviewCredit,
  });

  const week1 = schedule.weeks[0];
  const masteredCount = progressList.filter((p) => p.masteryState === 'MASTERED').length;
  const practicedCount = progressList.filter((p) => p.masteryState === 'PRACTICED').length;
  const learningCount = progressList.filter((p) => p.masteryState === 'LEARNING').length;

  const activeCareer =
    CAREER_TARGETS.find((t) => t.id === profile?.activeCareerTargetId) ?? CAREER_TARGETS[0];

  const nextRefId = schedule.nextRecommendedRefId;
  const nextLesson = nextRefId ? getLessonNode(nextRefId) : undefined;
  const nextAssess = GRAPH_ASSESSMENTS.find((a) => a.id === nextRefId);
  const nextProj = GRAPH_PROJECTS.find((p) => p.id === nextRefId);
  const nextLabel =
    nextLesson?.titleVi ?? nextAssess?.titleVi ?? nextProj?.titleVi ?? nextRefId;
  const cvGateWeek = schedule.weeks.findLast((week) => week.activities.some(
    (activity) => activity.refId.split('__part')[0] === 'assess-p06-mastery',
  ))?.week;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight m-0">
            Bảng điều khiển học tập AI Forge V2
          </h1>
          <p className="text-sm mt-1 m-0" style={{ color: 'var(--text-secondary)' }}>
            Lộ trình cá nhân hóa cho nền tảng C++ quay lại Python & AI/Computer Vision · Tối đa{' '}
            <span className="tabular-nums font-semibold">
              {profile?.weeklyBudgetMinutes ?? 420} phút/tuần
            </span>
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {snapshot && !profile?.diagnosticResult && (
            <Link href="/onboarding" className="btn-primary no-underline">
              <Compass size={16} aria-hidden="true" />
              <span>Làm bài chẩn đoán đầu vào</span>
            </Link>
          )}
          {storageError ? (
            <span role="alert">Chưa đọc được tiến độ. Hãy tải lại trang.</span>
          ) : snapshot && nextRefId ? (
            <Link href={getCurriculumActivityHref(nextRefId)} className="btn-secondary no-underline">
              <BookOpen size={16} aria-hidden="true" />
              <span>Học tiếp: {nextLabel}</span>
              <ArrowRight size={15} aria-hidden="true" />
            </Link>
          ) : snapshot ? (
            <Link href="/roadmap">Xem tiến độ lộ trình</Link>
          ) : (
            <span role="status">Đang tải tiến độ học tập…</span>
          )}
        </div>
      </div>

      {/* Top 4 KPI summary cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="surface-card p-4">
          <div className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
            Ngân sách Tuần 1
          </div>
          <div className="text-2xl font-bold tabular-nums mt-1">
            {week1?.totalMinutes ?? 350} / {schedule.weeklyCeilingMinutes} phút
          </div>
          <div className="text-xs mt-1 tabular-nums" style={{ color: 'var(--text-secondary)' }}>
            Gồm {week1?.reviewMinutes ?? 60} phút ôn tập chủ động
          </div>
        </div>

        <div className="surface-card p-4">
          <div className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
            Tiến độ Mastery (125 bài)
          </div>
          <div className="text-2xl font-bold tabular-nums mt-1">
            {masteredCount} đạt Mastered
          </div>
          <div className="text-xs mt-1 tabular-nums" style={{ color: 'var(--text-secondary)' }}>
            {practicedCount} đã thực hành · {learningCount} đang đọc ({GRAPH_LESSONS.length} tổng bài)
          </div>
        </div>

        <div className="surface-card p-4">
          <div className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
            Chẩn đoán & Rủi ro lệ thuộc AI
          </div>
          <div className="text-2xl font-bold mt-1">
            {profile?.diagnosticResult
              ? profile.diagnosticResult.aiDependencyRisk
              : 'Chưa đánh giá'}
          </div>
          <div className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>
            {profile?.diagnosticResult
              ? `Cổng Computer Vision dự kiến ở tuần ${cvGateWeek ?? schedule.coreWeeksCount}`
              : 'Mở /onboarding để xếp lộ trình từ thực lực thật'}
          </div>
        </div>

        <div className="surface-card p-4">
          <div className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
            Ôn tập đến hạn hôm nay
          </div>
          <div className="text-2xl font-bold tabular-nums mt-1">{dueReviews.length} mục</div>
          <div className="text-xs mt-1">
            <Link href="/notes" style={{ color: 'var(--accent)' }}>
              Mở hàng đợi ôn tập SM-2
            </Link>
          </div>
        </div>
      </div>

      {/* Quick actions and Active Target */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <section className="surface-card p-5 lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-semibold m-0">
              Kế hoạch Tuần 1 ({week1?.focusPhase ?? 'phase-00 / phase-01'})
            </h2>
            <Link href="/roadmap" className="text-xs font-medium" style={{ color: 'var(--accent)' }}>
              Xem toàn bộ {schedule.totalWeeksCount} tuần →
            </Link>
          </div>
          <div className="divide-y" style={{ borderColor: 'var(--border-hairline)' }}>
            {(week1?.activities ?? []).map((act) => {
              const baseId = act.refId.split('__part')[0] ?? act.refId;
              const targetHref = act.kind === 'review' ? '/notes' : getCurriculumActivityHref(baseId);
              return (
                <div
                  key={act.refId}
                  className="py-2.5 flex items-center justify-between gap-3 text-sm"
                >
                  <Link href={targetHref} className="font-medium no-underline hover:underline">
                    {act.titleVi}
                  </Link>
                  <span
                    className="text-xs tabular-nums shrink-0 inline-flex items-center gap-1"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    <Clock size={13} aria-hidden="true" />
                    {act.minutes} phút
                  </span>
                </div>
              );
            })}
          </div>
        </section>

        <section className="surface-card p-5 space-y-3">
          <div className="flex items-center gap-2">
            <ShieldCheck size={18} aria-hidden="true" style={{ color: 'var(--accent)' }} />
            <h2 className="text-base font-semibold m-0">Mục tiêu đang chọn</h2>
          </div>
          {(() => {
            const activeVi = activeCareer ? CAREER_TARGET_VI[activeCareer.id] : undefined;
            return (
              <>
                <div className="text-sm font-medium">
                  {activeVi?.roleTitleVi ?? activeCareer?.role_title}
                </div>
                <p className="text-xs m-0" style={{ color: 'var(--text-secondary)' }}>
                  {activeVi?.horizonVi ?? activeCareer?.horizon} ·{' '}
                  {activeCareer?.requirements.length ?? 0} nhóm năng lực cốt lõi.
                </p>
              </>
            );
          })()}
          <p className="text-xs m-0" style={{ color: 'var(--text-muted)' }}>
            Lưu ý trung thực: Thước đo chỉ phản ánh bằng chứng học tập trên IDE, không phải cam kết
            đậu phỏng vấn.
          </p>
          <div className="pt-2 flex flex-wrap gap-2">
            <Link href="/career" className="btn-secondary text-xs no-underline">
              Xem ma trận kỹ năng
            </Link>
            <Link href="/playground" className="btn-secondary text-xs no-underline">
              Mở Python Playground
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
