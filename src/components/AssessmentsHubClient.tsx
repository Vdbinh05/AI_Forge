'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, Lock } from 'lucide-react';
import type { AssessmentResult } from '@/types/domain';
import { GRAPH_ASSESSMENTS } from '@/lib/content/curriculum';
import { db, ensureInitializedStorage } from '@/lib/storage/db';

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
  const [results, setResults] = useState<AssessmentResult[]>([]);

  useEffect(() => {
    let active = true;
    void ensureInitializedStorage().then(async () => {
      const list = await db.assessmentResults.toArray();
      if (!active) return;
      setResults(list);
    });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight m-0">
          Hệ thống Kiểm tra Cổng Mastery (Exam Mode)
        </h1>
        <p className="text-sm mt-1 m-0" style={{ color: 'var(--text-secondary)' }}>
          Bài kiểm tra tắt toàn bộ gợi ý (Exam Mode). Chỉ khi đạt ngưỡng &gt;= 80% kết hợp tự giải
          bài code độc lập, kỹ năng mới đạt trạng thái MASTERED.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {GRAPH_ASSESSMENTS.map((ga) => {
          const full = authoredMeta[ga.id];
          const matching = results.filter((r) => r.assessmentId === ga.id);
          const bestScore = matching.reduce((max, r) => Math.max(max, r.score), 0);
          const hasPassed = matching.some((r) => r.passed);

          return (
            <article key={ga.id} className="surface-card p-4 flex flex-col justify-between gap-3">
              <div className="space-y-1">
                <div
                  className="flex items-center justify-between text-xs font-mono"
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
              </div>

              <div
                className="flex items-center justify-between pt-2 border-t"
                style={{ borderColor: 'var(--border-hairline)' }}
              >
                <span
                  className="text-xs font-medium inline-flex items-center gap-1 tabular-nums"
                  style={{ color: hasPassed ? 'var(--success)' : 'var(--text-muted)' }}
                >
                  {hasPassed ? (
                    <>
                      <CheckCircle2 size={14} aria-hidden="true" /> Đã đạt (
                      {Math.round(bestScore * 100)}%)
                    </>
                  ) : (
                    <>
                      <Lock size={14} aria-hidden="true" /> Chưa đạt
                    </>
                  )}
                </span>
                <Link href={`/assessments/${ga.id}`} className="btn-primary text-xs no-underline">
                  {full ? 'Mở bài kiểm tra' : 'Xem thông tin cổng'}
                </Link>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
