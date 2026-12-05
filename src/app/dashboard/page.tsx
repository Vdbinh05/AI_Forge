'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { liveQuery } from 'dexie';
import { ArrowRight, ArrowUpRight, BookOpen, Check, CircleHelp, Clock, Code2, RotateCcw, Target } from 'lucide-react';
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

  const activeWeek = schedule.weeks.find((week) => week.activities.some(
    (activity) => activity.refId.split('__part')[0] === nextRefId,
  )) ?? schedule.weeks[0];
  const nextActivity = activeWeek?.activities.find((activity) => activity.refId.split('__part')[0] === nextRefId);
  const activeVi = activeCareer ? CAREER_TARGET_VI[activeCareer.id] : undefined;
  const reviewCount = dueReviews.length;
  const completedRefs = snapshot?.completedRefIds;
  const risk = profile?.diagnosticResult?.aiDependencyRisk;
  const riskLabel = risk && { LOW: 'Thấp', MEDIUM: 'Trung bình', HIGH: 'Cao' }[risk];

  return (
    <div className="study-dashboard">
      <header className="study-page-heading">
        <h1>Bàn học</h1>
        <p>Lộ trình cá nhân từ Python đến AI và thị giác máy tính.</p>
      </header>

      <section className="study-resume" aria-label="Việc học tiếp theo">
        <div className="study-resume-content">
          {storageError ? (
            <p role="alert">Chưa đọc được tiến độ. Hãy tải lại trang.</p>
          ) : !snapshot ? (
            <p role="status">Đang tải tiến độ học tập…</p>
          ) : nextRefId ? (
            <Link href={getCurriculumActivityHref(nextRefId)} className="study-resume-link">
              <span className="study-resume-eyebrow"><BookOpen size={17} aria-hidden="true" /> Học tiếp:</span>
              <strong>{nextLabel}</strong>
              <ArrowRight className="study-resume-arrow" size={24} aria-hidden="true" />
            </Link>
          ) : (
            <Link href="/roadmap" className="study-resume-link">
              <span className="study-resume-eyebrow"><BookOpen size={17} aria-hidden="true" /> Lộ trình</span>
              <strong>Xem tiến độ lộ trình</strong>
              <ArrowRight className="study-resume-arrow" size={24} aria-hidden="true" />
            </Link>
          )}
          {snapshot && nextActivity && (
            <div className="study-resume-meta">
              <span><Clock size={15} aria-hidden="true" /> {nextActivity.minutes} phút</span>
              <span>Tuần {activeWeek?.week}</span>
            </div>
          )}
        </div>

        <div className="study-budget">
          <h2>Ngân sách tuần {activeWeek?.week ?? 1} (trần {schedule.weeklyCeilingMinutes}p)</h2>
          <p className="study-budget-value"><strong>{activeWeek?.totalMinutes ?? 0}</strong><span> / {schedule.weeklyCeilingMinutes} phút đã xếp lịch</span></p>
          <meter aria-label="Thời gian đã lên lịch trong tuần" min={0} max={schedule.weeklyCeilingMinutes} value={activeWeek?.totalMinutes ?? 0} />
          <p>{activeWeek?.reviewMinutes ?? 0} phút dành cho ôn tập định kỳ</p>
        </div>
      </section>

      <div className="study-dashboard-grid">
        <section className="study-week" aria-labelledby="study-week-title">
          <header className="study-section-heading">
            <div>
              <h2 id="study-week-title">Kế hoạch tuần {activeWeek?.week ?? 1}</h2>
              <p>{activeWeek?.titleVi.replace(/^Tuần \d+(?: \([^)]*\))?:\s*/, '')}</p>
            </div>
            <Link href="/roadmap" prefetch={false} className="study-inline-link">
              Lộ trình <ArrowUpRight size={15} aria-hidden="true" />
            </Link>
          </header>
          <ol className="study-activity-list">
            {(activeWeek?.activities ?? []).map((activity) => {
              const baseId = activity.refId.split('__part')[0] ?? activity.refId;
              const current = baseId === nextRefId && activity === nextActivity;
              const completed = completedRefs?.has(baseId);
              const href = activity.kind === 'review' ? '/notes' : getCurriculumActivityHref(baseId);
              return (
                <li key={activity.refId} data-current={current || undefined}>
                  <Link href={href} prefetch={false} className="study-activity-link">
                    <span className="study-activity-icon">
                      {completed ? <Check size={16} aria-hidden="true" /> :
                        activity.kind === 'review' ? <RotateCcw size={15} aria-hidden="true" /> :
                        current ? <ArrowRight size={15} aria-hidden="true" /> : <BookOpen size={15} aria-hidden="true" />}
                    </span>
                    <span className="study-activity-name">
                      {completed && <span className="sr-only">Hoàn thành. </span>}
                      {current && <span className="sr-only">Việc tiếp theo. </span>}
                      {activity.titleVi}
                    </span>
                    <span className="study-activity-duration">{activity.minutes} phút</span>
                  </Link>
                </li>
              );
            })}
          </ol>
        </section>

        <aside className="study-sidebar" aria-label="Tóm tắt học tập">
          <section className="study-side-section">
            <h2>Tiến độ học tập</h2>
            <p className="study-mastery-value"><strong>{masteredCount}</strong> đạt Mastered</p>
            <p className="study-muted">{practicedCount} đã thực hành · {learningCount} đang đọc · {GRAPH_LESSONS.length} bài</p>
            {riskLabel ? (
              <p className="study-muted">Rủi ro lệ thuộc AI: {riskLabel}. Cổng Computer Vision dự kiến tuần {cvGateWeek ?? schedule.coreWeeksCount}.</p>
            ) : snapshot && nextRefId !== 'assess-diag-00' ? (
              <Link href="/onboarding" prefetch={false} className="study-inline-link">
                <CircleHelp size={16} aria-hidden="true" /> Làm bài chẩn đoán đầu vào
              </Link>
            ) : null}
          </section>

          <section className="study-side-section">
            <h2>Ôn tập hôm nay</h2>
            <p className="study-muted">{reviewCount > 0 ? reviewCount + ' mục đến hạn' : 'Chưa có mục đến hạn'}</p>
            <Link href="/notes" prefetch={false} className="study-inline-link">
              Mở hàng đợi ôn tập <ArrowUpRight size={15} aria-hidden="true" />
            </Link>
          </section>

          <section className="study-side-section">
            <h2><Target size={17} aria-hidden="true" /> Mục tiêu nghề nghiệp</h2>
            <p className="study-career-title">{activeVi?.roleTitleVi ?? activeCareer?.role_title}</p>
            <Link href="/career" prefetch={false} className="study-inline-link">
              Xem ma trận kỹ năng <ArrowUpRight size={15} aria-hidden="true" />
            </Link>
            <Link href="/playground" prefetch={false} className="study-inline-link">
              <Code2 size={16} aria-hidden="true" /> Mở Python Playground
            </Link>
          </section>
        </aside>
      </div>
    </div>
  );
}
