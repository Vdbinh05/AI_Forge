'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Briefcase,
  CheckCircle2,
  ExternalLink,
  FileCode2,
  MessageSquareText,
  ShieldCheck,
} from 'lucide-react';
import type { SkillEvidence, UserProfile } from '@/types/domain';
import type { CareerPrepSpec } from '@/lib/content/serverContent';
import {
  CAREER_MATRIX_META,
  CAREER_TARGETS,
  GRAPH_ASSESSMENTS,
  GRAPH_LESSONS,
  GRAPH_PROJECTS,
  getLessonNode,
} from '@/lib/content/curriculum';
import {
  CAREER_EPISTEMIC_NOTE_VI,
  CAREER_REQUIREMENT_VI,
  CAREER_TARGET_VI,
} from '@/lib/content/careerTranslations';
import { computeIndependentSolvedExerciseIds } from '@/lib/assessments/mastery';
import {
  ensureInitializedStorage,
  subscribeLiveQueryWhenVisible,
  updateUserProfile,
} from '@/lib/storage/db';
import { readCurriculumProgress } from '@/lib/storage/curriculumProgress';
import {
  deriveSkillEvidence,
  getLessonCoreRequiredExerciseIds,
  getLessonMasteryGateId,
  getLessonVariantsMap,
} from '@/lib/curriculum/prerequisites';
import { DATA_ANALYST_CAREER_ID, resolveActiveLearningPath } from '@/lib/scheduling/planner';
import {
  LEARNING_PATH_META_VI,
  buildCoherentCareerUpdate,
} from '@/components/adaptiveScheduleUi';
import { CopyablePre } from '@/components/ForgeMotifs';
import { MarkdownLesson } from '@/components/MarkdownLesson';
import { safeExternalUrl } from '@/lib/security/urls';

const EPISTEMIC_LABELS_VI: Record<string, string> = {
  VERIFIED_MANDATORY: 'Đã xác minh bắt buộc',
  VERIFIED_PREFERRED: 'Đã xác minh ưu tiên',
  HISTORICAL: 'Tin cũ (tham chiếu lịch sử)',
  INFERRED_PREPARATION: 'Suy luận chuẩn bị hợp lý',
  UNKNOWN_UNVERIFIED: 'Chưa thể kiểm chứng trước',
};

type CareerTab = 'matrix' | 'portfolio' | 'interviews';

export function CareerCenterClient({ prep }: { prep: CareerPrepSpec | null }) {
  const [tab, setTab] = useState<CareerTab>('matrix');
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [independentSolvedCount, setIndependentSolvedCount] = useState(0);
  const [passedAssessmentIds, setPassedAssessmentIds] = useState(new Set<string>());
  const [skillEvidence, setSkillEvidence] = useState<SkillEvidence[]>([]);
  const [completedProjects, setCompletedProjects] = useState<Set<string>>(new Set());

  const [interviewCategory, setInterviewCategory] = useState<string>('ALL');
  const [revealedRubrics, setRevealedRubrics] = useState<Record<string, boolean>>({});
  const [checkedRubrics, setCheckedRubrics] = useState<Record<string, boolean>>({});
  const [careerNotice, setCareerNotice] = useState('');

  useEffect(() => {
    let active = true;
    const allLessonIds = GRAPH_LESSONS.map((l) => l.id);
    const subscription = ensureInitializedStorage()
      .then(() => {
        if (!active) return;
        return subscribeLiveQueryWhenVisible(readCurriculumProgress, {
          next: (progress) => {
            if (!active) return;
            setProfile(progress.profile);
            const solvedSet = computeIndependentSolvedExerciseIds({
              lessonIds: allLessonIds,
              codingAttempts: progress.codingAttempts,
              taintedExerciseIds: progress.taintedExerciseIds,
              exerciseStates: progress.exerciseStates,
              getCoreIds: getLessonCoreRequiredExerciseIds,
              getVariantsMap: getLessonVariantsMap,
              isGatePassed: (lessonId) => {
                const gateId =
                  getLessonMasteryGateId(lessonId) ??
                  (lessonId === 'lesson-p00-01' ? 'assess-diag-00' : undefined);
                return Boolean(gateId && progress.completedRefIds.has(gateId));
              },
            });
            setIndependentSolvedCount(solvedSet.size);
            setPassedAssessmentIds(
              new Set(
                GRAPH_ASSESSMENTS.map((assessment) => assessment.id).filter((id) =>
                  progress.completedRefIds.has(id),
                ),
              ),
            );
            setSkillEvidence(deriveSkillEvidence(progress));
            setCompletedProjects(new Set(progress.completedProjectIds));
          },
        });
      })
      .catch(() => {});
    return () => {
      active = false;
      void subscription.then((sub) => sub?.unsubscribe());
    };
  }, []);

  const handleSelectTarget = async (targetId: string) => {
    const base = profile ?? { learningPath: undefined, activeCareerTargetId: 'career-fpt-ai-intern' };
    const coherent = buildCoherentCareerUpdate(base, targetId);
    const updated = await updateUserProfile({
      activeCareerTargetId: coherent.activeCareerTargetId,
      ...(coherent.learningPath !== undefined ? { learningPath: coherent.learningPath } : {}),
    });
    setProfile(updated);
    if (coherent.scheduleChanged) {
      setCareerNotice(LEARNING_PATH_META_VI[coherent.nextEffectivePath].switchNoticeVi);
    } else {
      const targetLabel = CAREER_TARGET_VI[targetId]?.roleTitleVi ?? targetId;
      setCareerNotice(
        `Đã đặt "${targetLabel}" làm mục tiêu nghề nghiệp chính (giữ nhánh ${LEARNING_PATH_META_VI[coherent.nextEffectivePath].titleVi}).`,
      );
    }
  };

  const masteredSkillIds = new Set(
    skillEvidence.filter((s) => s.masteryState === 'MASTERED').map((s) => s.skillId),
  );

  const categories = prep
    ? Array.from(new Set(prep.interviewBanks.map((q) => q.category)))
    : [];

  const filteredQuestions = (prep?.interviewBanks ?? []).filter(
    (q) => interviewCategory === 'ALL' || q.category === interviewCategory,
  );

  return (
    <div className="space-y-6">
      <header className="study-page-heading">
        <div>
          <h1>Trung tâm Nghề nghiệp &amp; Portfolio (FPT AI · Data Analyst · NVIDIA TAO · Qualcomm)</h1>
          <p>
            {CAREER_EPISTEMIC_NOTE_VI} · Chuẩn năng lực AI Forge V3 (Xác minh nguồn gần nhất:{' '}
            {CAREER_MATRIX_META.verified_at})
          </p>
        </div>
      </header>

      {careerNotice && (
        <div
          role="status"
          className="rounded-md border p-3 text-xs leading-relaxed"
          style={{
            backgroundColor: 'var(--success-soft)',
            borderColor: 'var(--success)',
            color: 'var(--text-primary)',
          }}
        >
          {careerNotice}
        </div>
      )}

      {/* Honest Evidence Ledger */}
      <div className="surface-card p-4 text-xs flex flex-wrap items-center gap-x-6 gap-y-2 tabular-nums">
        <span>
          Nhánh lịch đang hoạt động:{' '}
          <strong>
            {
              LEARNING_PATH_META_VI[
                resolveActiveLearningPath({
                  learningPath: profile?.learningPath,
                  activeCareerTargetId: profile?.activeCareerTargetId,
                })
              ].titleVi
            }
          </strong>
        </span>
        <span>
          Bài tập tự giải độc lập: <strong>{independentSolvedCount}</strong>
        </span>
        <span>
          Kỹ năng MASTERED: <strong>{masteredSkillIds.size}</strong>
        </span>
        <span>
          Cổng đánh giá đã qua: <strong>{passedAssessmentIds.size}</strong>
        </span>
        <span>
          Dự án đã hoàn thành: <strong>{completedProjects.size}</strong>
        </span>
      </div>

      {/* Navigation Tabs */}
      <div
        role="tablist"
        aria-label="Các mục Trung tâm Nghề nghiệp"
        className="flex flex-wrap gap-2 border-b pb-3"
        style={{ borderColor: 'var(--border-hairline)' }}
      >
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'matrix'}
          onClick={() => setTab('matrix')}
          className={tab === 'matrix' ? 'btn-primary text-xs' : 'btn-secondary text-xs'}
        >
          <Briefcase size={14} strokeWidth={1.5} aria-hidden="true" />
          <span>Ma trận Năng lực &amp; Lỗ hổng</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'portfolio'}
          onClick={() => setTab('portfolio')}
          className={tab === 'portfolio' ? 'btn-primary text-xs' : 'btn-secondary text-xs'}
        >
          <FileCode2 size={14} strokeWidth={1.5} aria-hidden="true" />
          <span>CV, GitHub README &amp; Chống lệ thuộc AI</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'interviews'}
          onClick={() => setTab('interviews')}
          className={tab === 'interviews' ? 'btn-primary text-xs' : 'btn-secondary text-xs'}
        >
          <MessageSquareText size={14} strokeWidth={1.5} aria-hidden="true" />
          <span>Ngân hàng Phỏng vấn ({prep?.interviewBanks.length ?? 0} câu)</span>
        </button>
      </div>

      {/* Tab 1: Live Career Matrix + Honest Gaps */}
      {tab === 'matrix' && (
        <div className="space-y-6">
          {CAREER_TARGETS.map((target) => {
            const isActive = profile?.activeCareerTargetId === target.id;
            const targetVi = CAREER_TARGET_VI[target.id];
            const isDaTarget = target.id === DATA_ANALYST_CAREER_ID;
            const uniqueTargetSkills = Array.from(
              new Set(target.requirements.flatMap((req) => req.skillIds)),
            );
            const masteredTargetSkillsCount = uniqueTargetSkills.filter((s) =>
              masteredSkillIds.has(s),
            ).length;
            const targetSkillPct =
              uniqueTargetSkills.length > 0
                ? Math.round((masteredTargetSkillsCount / uniqueTargetSkills.length) * 100)
                : 0;
            return (
              <section key={target.id} className="surface-card p-5 space-y-4">
                <div
                  className="flex flex-wrap items-start justify-between gap-2 border-b pb-3"
                  style={{ borderColor: 'var(--border-hairline)' }}
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs font-mono" style={{ color: 'var(--text-muted)' }}>
                      <span>
                        {targetVi?.targetLabelVi ?? target.target_code} · {target.company}{' '}
                        {isActive ? '· (MỤC TIÊU ĐANG CHỌN)' : ''}
                      </span>
                      <span
                        className="rounded border px-1.5 py-0.5 text-[11px]"
                        style={{
                          backgroundColor: isDaTarget ? 'var(--accent-soft)' : 'var(--bg-subtle)',
                          borderColor: isDaTarget ? 'var(--accent)' : 'var(--border-hairline)',
                          color: isDaTarget ? 'var(--accent)' : 'var(--text-secondary)',
                        }}
                      >
                        {isDaTarget ? 'Nhánh Phân tích Dữ liệu' : 'Nhánh Kỹ sư AI'}
                      </span>
                      <span
                        className="rounded border px-1.5 py-0.5 text-[11px] tabular-nums"
                        style={{
                          backgroundColor: 'var(--bg-subtle)',
                          borderColor: 'var(--border-hairline)',
                          color: 'var(--text-secondary)',
                        }}
                      >
                        Kỹ năng Mastered: {masteredTargetSkillsCount}/{uniqueTargetSkills.length} ({targetSkillPct}%)
                      </span>
                    </div>
                    <h2 className="text-lg font-semibold m-0">
                      {targetVi?.roleTitleVi ?? target.role_title}
                    </h2>
                    <div className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                      Khung thời gian dự kiến: {targetVi?.horizonVi ?? target.horizon}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {!isActive && (
                      <button
                        type="button"
                        onClick={() => handleSelectTarget(target.id)}
                        className="btn-secondary text-xs"
                      >
                        Đặt làm mục tiêu chính
                      </button>
                    )}
                    <ShieldCheck
                      size={20}
                      strokeWidth={1.5}
                      style={{ color: isActive ? 'var(--accent)' : 'var(--text-muted)' }}
                      aria-hidden="true"
                    />
                  </div>
                </div>

                <div
                  className="rounded-md border p-3 text-xs"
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
                        <th className="p-2.5 text-left border-b min-w-[13rem]">Yêu cầu năng lực</th>
                        <th className="p-2.5 text-left border-b min-w-[10rem]">Độ tin cậy nguồn</th>
                        <th className="p-2.5 text-left border-b min-w-[13rem]">Bằng chứng &amp; Lỗ hổng</th>
                        <th className="p-2.5 text-left border-b min-w-[7rem]">Liên kết</th>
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
                        const missingAssess = effectiveAssessIds.filter(
                          (id) => !passedAssessmentIds.has(id),
                        );
                        const missingProj = req.projectIds.filter(
                          (id) => !completedProjects.has(id),
                        );
                        const matchedSkills = req.skillIds.filter((s) =>
                          masteredSkillIds.has(s),
                        ).length;
                        const matchedAssess = effectiveAssessIds.length - missingAssess.length;
                        const matchedProj = req.projectIds.length - missingProj.length;

                        return (
                          <tr
                            key={req.id}
                            className="border-t align-top"
                            style={{ borderColor: 'var(--border-hairline)' }}
                          >
                            <td className="p-2.5">
                              <div className="font-semibold text-sm">
                                {reqVi?.titleVi ?? req.title}
                              </div>
                              <div className="mt-0.5 leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                                {reqVi?.whyVi ?? req.why_it_matters}
                              </div>
                            </td>
                            <td className="p-2.5 font-mono">
                              <div>{req.epistemic_status}</div>
                              <div style={{ color: 'var(--text-muted)' }}>
                                {EPISTEMIC_LABELS_VI[req.epistemic_status]}
                              </div>
                            </td>
                            <td className="p-2.5 tabular-nums space-y-1">
                              <div>
                                Kỹ năng Mastered: {matchedSkills}/{req.skillIds.length}
                              </div>
                              <div>
                                Cổng kiểm tra: {matchedAssess}/{effectiveAssessIds.length}
                              </div>
                              <div>
                                Dự án nghiệm thu: {matchedProj}/{req.projectIds.length}
                              </div>
                              {(missingAssess.length > 0 || missingProj.length > 0) && (
                                <div
                                  className="flex flex-wrap items-center gap-1.5 text-[11px]"
                                  style={{ color: 'var(--warning)' }}
                                >
                                  <span className="font-medium">Còn thiếu:</span>
                                  {missingAssess.map((id) => {
                                    const assessMeta = GRAPH_ASSESSMENTS.find((a) => a.id === id);
                                    return (
                                      <Link
                                        key={id}
                                        href={`/assessments/${id}`}
                                        title={assessMeta?.titleVi ?? id}
                                        className="inline-flex items-center rounded border px-1.5 py-0.5 text-[11px] underline decoration-dotted"
                                        style={{
                                          backgroundColor: 'var(--warning-soft)',
                                          borderColor: 'var(--warning)',
                                          color: 'var(--warning)',
                                        }}
                                      >
                                        {assessMeta?.titleVi ?? id}
                                      </Link>
                                    );
                                  })}
                                  {missingProj.map((id) => {
                                    const projMeta = GRAPH_PROJECTS.find((p) => p.id === id);
                                    return (
                                      <Link
                                        key={id}
                                        href={`/projects/${id}`}
                                        title={projMeta?.titleVi ?? id}
                                        className="inline-flex items-center rounded border px-1.5 py-0.5 text-[11px] underline decoration-dotted"
                                        style={{
                                          backgroundColor: 'var(--warning-soft)',
                                          borderColor: 'var(--warning)',
                                          color: 'var(--warning)',
                                        }}
                                      >
                                        {projMeta?.titleVi ?? id}
                                      </Link>
                                    );
                                  })}
                                </div>
                              )}
                            </td>
                            <td className="p-2.5 space-y-1">
                              {(() => {
                                const safeHref = safeExternalUrl(req.source_url);
                                if (!safeHref) return null;
                                return (
                                  <div>
                                    <a
                                      href={safeHref}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="inline-flex items-center gap-1"
                                      style={{ color: 'var(--accent)' }}
                                    >
                                      Nguồn <ExternalLink size={11} strokeWidth={1.5} aria-hidden="true" />
                                    </a>
                                  </div>
                                );
                              })()}
                              {req.lessonIds[0] && (
                                <div>
                                  <Link href={`/learn/${req.lessonIds[0]}`} style={{ color: 'var(--accent)' }}>
                                    {getLessonNode(req.lessonIds[0])?.titleVi ?? req.lessonIds[0]}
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
      )}

      {/* Tab 2: CV Blueprint, GitHub README, Repo Hygiene & Anti-AI Defense */}
      {tab === 'portfolio' && prep && (
        <div className="space-y-6">
          <div
            className="rounded-md border px-4 py-3 text-xs"
            style={{
              backgroundColor: 'var(--warning-soft)',
              borderColor: 'var(--warning)',
            }}
          >
            <strong>Nguyên tắc trung thực CV &amp; Portfolio:</strong> {prep.honestyNoteVi}
          </div>

          <section className="surface-card p-5 space-y-4">
            <h2 className="text-lg font-semibold m-0">{prep.cvBlueprint.titleVi}</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {prep.cvBlueprint.sectionsVi.map((sec) => (
                <div key={sec.id} className="surface-subtle p-3.5 space-y-1 text-xs">
                  <div className="font-semibold text-sm">{sec.headingVi}</div>
                  <p className="m-0 leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                    <MarkdownLesson inline content={sec.guidanceVi} />
                  </p>
                </div>
              ))}
            </div>
            <div>
              <h3 className="text-sm font-semibold m-0 mb-2">Khung CV Markdown (Điền số đo thật của bạn)</h3>
              <CopyablePre
                rawText={prep.cvBlueprint.templateMd}
                className="rounded border p-3.5 text-xs font-mono overflow-x-auto m-0"
                style={{ backgroundColor: 'var(--bg-code)', borderColor: 'var(--border-hairline)' }}
              >
                <code>{prep.cvBlueprint.templateMd}</code>
              </CopyablePre>
            </div>
            <div className="surface-subtle p-3.5 text-xs space-y-1">
              <div className="font-semibold" style={{ color: 'var(--danger)' }}>
                Cấm kỵ khi viết CV:
              </div>
              <ul className="m-0 pl-5 space-y-1" style={{ color: 'var(--text-secondary)' }}>
                {prep.cvBlueprint.antiPatternsVi.map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ul>
            </div>
          </section>

          <section className="surface-card p-5 space-y-4">
            <h2 className="text-lg font-semibold m-0">
              GitHub Profile README, Kỷ luật Repo &amp; Bảo vệ Code trước Phỏng vấn
            </h2>
            <div>
              <h3 className="text-sm font-semibold m-0 mb-2">Mẫu GitHub Profile README</h3>
              <CopyablePre
                rawText={prep.githubAndDefense.githubProfileReadmeMd}
                className="rounded border p-3.5 text-xs font-mono overflow-x-auto m-0"
                style={{ backgroundColor: 'var(--bg-code)', borderColor: 'var(--border-hairline)' }}
              >
                <code>{prep.githubAndDefense.githubProfileReadmeMd}</code>
              </CopyablePre>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="surface-subtle p-4 space-y-2 text-xs">
                <h3 className="text-sm font-semibold m-0">Kỷ luật Git &amp; Tổ chức Repo Sạch</h3>
                <ul className="m-0 pl-5 space-y-1.5" style={{ color: 'var(--text-secondary)' }}>
                  {prep.githubAndDefense.repoHygieneRulesVi.map((rule, i) => (
                    <li key={i}>
                      <MarkdownLesson inline content={rule} />
                    </li>
                  ))}
                </ul>
              </div>
              <div className="surface-subtle p-4 space-y-2 text-xs">
                <h3 className="text-sm font-semibold m-0">Checklist LinkedIn &amp; Nộp hồ sơ</h3>
                <ul className="m-0 pl-5 space-y-1.5" style={{ color: 'var(--text-secondary)' }}>
                  {prep.githubAndDefense.linkedinChecklistVi.map((item, i) => (
                    <li key={i}>
                      <MarkdownLesson inline content={item} />
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="space-y-2">
              <h3 className="text-sm font-semibold m-0">
                4 Quy tắc Bảo vệ Code Chống lệ thuộc AI (Anti-AI Defense)
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {prep.githubAndDefense.antiAiDefenseRulesVi.map((r, idx) => (
                  <div key={idx} className="surface-subtle p-3.5 text-xs space-y-1">
                    <div className="font-semibold text-sm">{r.titleVi}</div>
                    <div style={{ color: 'var(--text-secondary)' }}>
                      <MarkdownLesson inline content={r.detailVi} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        </div>
      )}

      {/* Tab 3: Structured Interview Question Banks */}
      {tab === 'interviews' && prep && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Lọc câu hỏi phỏng vấn theo nhóm">
            <button
              type="button"
              aria-pressed={interviewCategory === 'ALL'}
              onClick={() => setInterviewCategory('ALL')}
              className={interviewCategory === 'ALL' ? 'btn-primary text-xs' : 'btn-secondary text-xs'}
            >
              Tất cả ({prep.interviewBanks.length})
            </button>
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                aria-pressed={interviewCategory === cat}
                onClick={() => setInterviewCategory(cat)}
                className={interviewCategory === cat ? 'btn-primary text-xs' : 'btn-secondary text-xs'}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="space-y-4">
            {filteredQuestions.map((q) => {
              const isShown = Boolean(revealedRubrics[q.id]);
              return (
                <article key={q.id} className="surface-card p-5 space-y-3">
                  <div
                    className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    <span>
                      {q.category} · {q.difficulty}
                    </span>
                    <span>{q.id}</span>
                  </div>
                  <div className="text-sm font-semibold">
                    <MarkdownLesson inline content={q.questionVi} />
                  </div>
                  <div lang="en" className="text-xs italic" style={{ color: 'var(--text-muted)' }}>
                    EN prompt: {q.promptEn}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      className="btn-secondary text-xs"
                      onClick={() =>
                        setRevealedRubrics((prev) => ({ ...prev, [q.id]: !prev[q.id] }))
                      }
                    >
                      <CheckCircle2 size={14} strokeWidth={1.5} aria-hidden="true" />
                      <span>{isShown ? 'Ẩn Rubric chấm điểm' : 'Mở Rubric & Bẫy thường gặp'}</span>
                    </button>
                  </div>
                  {isShown && (
                    <div className="surface-subtle p-4 space-y-2.5 text-xs">
                      <div className="font-semibold">
                        Tiêu chí tự chấm câu trả lời (Tự đánh dấu khi đã nói trôi chảy):
                      </div>
                      <div className="space-y-1.5">
                        {q.rubricChecklistVi.map((rub, idx) => {
                          const key = `${q.id}-${idx}`;
                          return (
                            <label key={key} className="flex items-start gap-2 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={Boolean(checkedRubrics[key])}
                                onChange={(e) =>
                                  setCheckedRubrics((p) => ({ ...p, [key]: e.target.checked }))
                                }
                                className="mt-0.5"
                              />
                              <span style={{ color: 'var(--text-secondary)' }}>
                                <MarkdownLesson inline content={rub} />
                              </span>
                            </label>
                          );
                        })}
                      </div>
                      <div
                        className="pt-2 border-t text-xs"
                        style={{ borderColor: 'var(--border-hairline)', color: 'var(--danger)' }}
                      >
                        <strong>Bẫy thí sinh hay mắc:</strong>{' '}
                        <MarkdownLesson inline content={q.commonTrapVi} />
                      </div>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
