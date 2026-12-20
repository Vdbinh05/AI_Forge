'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, Lock } from 'lucide-react';
import { GRAPH_ASSESSMENTS } from '@/lib/content/curriculum';
import { getMissingPrerequisites } from '@/lib/curriculum/prerequisites';
import { readCurriculumProgress } from '@/lib/storage/curriculumProgress';
import { ensureInitializedStorage, subscribeLiveQueryWhenVisible } from '@/lib/storage/db';

export interface AuthoredAssessmentSummary {
  id: string;
  questionCount: number;
  examModeDefault: boolean;
}

export function AssessmentsHubClient({
  authoredMeta,
}: {
  authoredMeta: Record<string, AuthoredAssessmentSummary>;
}) {
  const [progress, setProgress] = useState<Awaited<ReturnType<typeof readCurriculumProgress>>>();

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

  const passedGatesCount = new Set(
    (progress?.officialAssessmentResults ?? []).map((r) => r.assessmentId),
  ).size;

  return (
    <div className="space-y-5">
      <header className="study-page-heading">
        <div>
          <h1>Hệ thống Kiểm tra Cổng Mastery (Exam Mode)</h1>
          <p>
            Bài kiểm tra tắt toàn bộ gợi ý L1–L6. Chỉ khi đạt ngưỡng &gt;= 80% và giải đúng toàn bộ câu code, kỹ năng mới đạt MASTERED.
          </p>
        </div>
        <span className="font-mono text-xs tabular-nums" style={{ color: 'var(--text-muted)' }}>
          Đã vượt qua: {passedGatesCount}/{GRAPH_ASSESSMENTS.length} cổng
        </span>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {GRAPH_ASSESSMENTS.map((ga) => {
          const full = authoredMeta[ga.id];
          const isDiagnostic = ga.id === 'assess-diag-00';
          const matching = (progress?.officialAssessmentResults ?? []).filter(
            (r) => r.assessmentId === ga.id,
          );
          const latest = (
            isDiagnostic
              ? (progress?.diagnosticHistory ?? [])
              : (progress?.eligibleAssessmentHistory ?? [])
          )
            .filter((result) => result.assessmentId === ga.id)
            .sort((a, b) => b.completedAt.localeCompare(a.completedAt))[0];
          const bestScore = matching.reduce((max, r) => Math.max(max, r.score), 0);
          const hasPassed = matching.length > 0;
          const unavailable =
            !isDiagnostic &&
            (!progress || getMissingPrerequisites(ga.id, progress.completedRefIds).length > 0);

          return (
            <article key={ga.id} className="surface-card p-5 flex flex-col justify-between gap-3">
              <div className="space-y-1.5">
                <div
                  className="flex items-center justify-between text-xs font-mono tabular-nums"
                  style={{ color: 'var(--text-muted)' }}
                >
                  <span>{ga.id}</span>
                  <span>~{ga.estMinutes} phút</span>
                </div>
                <h2 className="text-base font-semibold m-0">{ga.titleVi}</h2>
                <div className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                  {full
                    ? `${full.questionCount} câu hỏi đa dạng · ${full.examModeDefault ? 'Exam Mode mặc định' : 'Chẩn đoán'}`
                    : 'Đề kiểm tra cổng tổng thể (theo khung lộ trình)'}
                </div>
                {latest && (
                  <p className="text-xs m-0 font-mono tabular-nums" style={{ color: 'var(--text-secondary)' }}>
                    {isDiagnostic ? 'Chẩn đoán gần nhất' : 'Lần làm gần nhất'} đạt{' '}
                    {Math.round(latest.score * 100)}%{' '}
                    {isDiagnostic ? '· Đã ghi nhận' : latest.passed ? '· Đã qua cổng' : '· Cần ôn lại'}
                  </p>
                )}
              </div>

              <div
                className="flex items-center justify-between pt-3 border-t"
                style={{ borderColor: 'var(--border-hairline)' }}
              >
                <span
                  className="text-xs font-medium inline-flex items-center gap-1.5 tabular-nums"
                  style={{ color: hasPassed ? 'var(--success)' : 'var(--text-muted)' }}
                >
                  {hasPassed ? (
                    <>
                      <CheckCircle2 size={14} strokeWidth={1.5} aria-hidden="true" /> Đã đạt (
                      {Math.round(bestScore * 100)}%)
                    </>
                  ) : (
                    <>
                      <Lock size={14} strokeWidth={1.5} aria-hidden="true" />
                      {unavailable
                        ? 'Chờ điều kiện tiên quyết'
                        : isDiagnostic
                          ? latest
                            ? 'Đã làm chẩn đoán'
                            : 'Chưa làm chẩn đoán'
                          : 'Chưa đạt'}
                    </>
                  )}
                </span>
                <Link
                  href={isDiagnostic ? '/onboarding' : `/assessments/${ga.id}`}
                  className={full && !unavailable ? 'btn-primary text-xs no-underline' : 'btn-secondary text-xs no-underline'}
                >
                  {full && !unavailable ? 'Mở bài kiểm tra' : 'Xem thông tin cổng'}
                </Link>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
