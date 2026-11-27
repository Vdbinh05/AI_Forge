'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ExternalLink, ShieldCheck } from 'lucide-react';
import type { AssessmentResult, CodingAttempt, UserProfile } from '@/types/domain';
import {
  CAREER_MATRIX_META,
  CAREER_TARGETS,
} from '@/lib/content/curriculum';
import {
  CAREER_EPISTEMIC_NOTE_VI,
  CAREER_REQUIREMENT_VI,
  CAREER_TARGET_VI,
} from '@/lib/content/careerTranslations';
import { db, ensureInitializedStorage } from '@/lib/storage/db';

const EPISTEMIC_LABELS_VI: Record<string, string> = {
  VERIFIED_MANDATORY: 'Đã xác minh bắt buộc',
  VERIFIED_PREFERRED: 'Đã xác minh ưu tiên',
  HISTORICAL: 'Tin cũ (tham chiếu lịch sử)',
  INFERRED_PREPARATION: 'Suy luận chuẩn bị hợp lý',
  UNKNOWN_UNVERIFIED: 'Chưa thể kiểm chứng trước',
};

export default function CareerMatrixPage() {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [attempts, setAttempts] = useState<CodingAttempt[]>([]);
  const [assessments, setAssessments] = useState<AssessmentResult[]>([]);
  const [completedProjects, setCompletedProjects] = useState<Set<string>>(new Set());

  useEffect(() => {
    let active = true;
    void ensureInitializedStorage().then(async ({ profile: p }) => {
      const [att, res, proj] = await Promise.all([
        db.codingAttempts.toArray(),
        db.assessmentResults.toArray(),
        db.completedProjects.toArray(),
      ]);
      if (!active) return;
      setProfile(p);
      setAttempts(att);
      setAssessments(res);
      setCompletedProjects(new Set(proj.map((item) => item.id)));
    });
    return () => {
      active = false;
    };
  }, []);

  const passedAssessmentIds = new Set(assessments.filter((a) => a.passed).map((a) => a.assessmentId));
  const independentSolvedCount = new Set(
    attempts.filter((a) => a.passed && !a.usedSolutionReveal).map((a) => a.exerciseId),
  ).size;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight m-0">
          Ma trận Năng lực Nghề nghiệp (FPT AI · NVIDIA TAO · Qualcomm)
        </h1>
        <p className="text-sm mt-1 m-0" style={{ color: 'var(--text-secondary)' }}>
          {CAREER_EPISTEMIC_NOTE_VI} (Xác minh nguồn gần nhất: {CAREER_MATRIX_META.verified_at})
        </p>
      </div>

      <div className="surface-card p-4 text-xs flex flex-wrap items-center gap-4 tabular-nums">
        <span>Bài tập tự giải độc lập: <strong>{independentSolvedCount}</strong></span>
        <span>Cổng đánh giá đã qua: <strong>{passedAssessmentIds.size}</strong></span>
        <span>Dự án đã hoàn thành: <strong>{completedProjects.size}</strong></span>
      </div>

      <div className="space-y-6">
        {CAREER_TARGETS.map((target) => {
          const isActive = profile?.activeCareerTargetId === target.id;
          const targetVi = CAREER_TARGET_VI[target.id];
          return (
            <section key={target.id} className="surface-card p-5 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-2 border-b pb-3" style={{ borderColor: 'var(--border-hairline)' }}>
                <div>
                  <div className="text-xs font-mono" style={{ color: 'var(--text-muted)' }}>
                    {targetVi?.targetLabelVi ?? target.target_code} · {target.company}{' '}
                    {isActive ? '· (MỤC TIÊU ĐANG CHỌN)' : ''}
                  </div>
                  <h2 className="text-lg font-bold m-0">
                    {targetVi?.roleTitleVi ?? target.role_title}
                  </h2>
                  <div className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                    Khung thời gian dự kiến: {targetVi?.horizonVi ?? target.horizon}
                  </div>
                </div>
                <ShieldCheck size={20} style={{ color: isActive ? 'var(--accent)' : 'var(--text-muted)' }} aria-hidden="true" />
              </div>

              <div
                className="rounded border p-3 text-xs"
                style={{
                  backgroundColor: 'var(--bg-subtle)',
                  borderColor: 'var(--border-hairline)',
                  color: 'var(--text-secondary)',
                }}
              >
                <strong>Minh bạch nguồn tin:</strong>{' '}
                {targetVi?.disclaimerVi ?? target.readiness_disclaimer}
              </div>

              <div className="table-scroll-container">
                <table className="w-full text-xs border-collapse">
                  <thead>
                    <tr style={{ backgroundColor: 'var(--bg-subtle)' }}>
                      <th className="p-2.5 text-left border-b">Yêu cầu năng lực</th>
                      <th className="p-2.5 text-left border-b">Độ tin cậy nguồn</th>
                      <th className="p-2.5 text-left border-b">Bằng chứng hiện tại</th>
                      <th className="p-2.5 text-left border-b">Liên kết</th>
                    </tr>
                  </thead>
                  <tbody>
                    {target.requirements.map((req) => {
                      const reqVi = CAREER_REQUIREMENT_VI[req.id];
                      const effectiveAssessIds =
                        req.id === 'req-nvidia-benchmarking-research' &&
                        !req.assessmentIds.includes('assess-eng-mastery')
                          ? [...req.assessmentIds, 'assess-eng-mastery']
                          : req.assessmentIds;
                      const matchedAssess = effectiveAssessIds.filter((id) =>
                        passedAssessmentIds.has(id),
                      ).length;
                      const matchedProj = req.projectIds.filter((id) =>
                        completedProjects.has(id),
                      ).length;
                      return (
                        <tr key={req.id} className="border-t" style={{ borderColor: 'var(--border-hairline)' }}>
                          <td className="p-2.5">
                            <div className="font-semibold text-sm">
                              {reqVi?.titleVi ?? req.title}
                            </div>
                            <div className="mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                              {reqVi?.whyVi ?? req.why_it_matters}
                            </div>
                          </td>
                          <td className="p-2.5 font-mono">
                            <div>{req.epistemic_status}</div>
                            <div style={{ color: 'var(--text-muted)' }}>
                              {EPISTEMIC_LABELS_VI[req.epistemic_status]}
                            </div>
                          </td>
                          <td className="p-2.5 tabular-nums">
                            <div>
                              Kiểm tra: {matchedAssess}/{effectiveAssessIds.length}
                            </div>
                            <div>
                              Dự án: {matchedProj}/{req.projectIds.length}
                            </div>
                          </td>
                          <td className="p-2.5 space-y-1">
                            <div>
                              <a
                                href={req.source_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1"
                                style={{ color: 'var(--accent)' }}
                              >
                                Nguồn <ExternalLink size={11} aria-hidden="true" />
                              </a>
                            </div>
                            {req.lessonIds[0] && (
                              <div>
                                <Link href={`/learn/${req.lessonIds[0]}`}>
                                  {req.lessonIds[0]}
                                </Link>
                              </div>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
