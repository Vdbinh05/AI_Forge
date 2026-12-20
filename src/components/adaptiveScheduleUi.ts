import type { LearningPath, UserProfile } from '@/types/domain';
import { getCurriculumActivityHref } from '@/lib/curriculum/prerequisites';
import {
  DATA_ANALYST_CAREER_ID,
  applyCoherentProfileUpdate,
  buildAdaptiveScheduleFromSnapshot,
  buildAdaptiveScheduleOptions,
  getScheduledActivityNavigationInfo,
  previewProfilePathTransition,
  resolveActiveLearningPath,
  resolveLessonScheduleNavigation,
  stripActivityPartSuffix,
  summarizeScheduledWeekProgress,
  type ScheduleProfileSource,
} from '@/lib/scheduling/planner';

export const DEFAULT_AI_CAREER_ID = 'career-fpt-ai-intern';

export {
  applyCoherentProfileUpdate,
  buildAdaptiveScheduleFromSnapshot,
  buildAdaptiveScheduleOptions,
  getScheduledActivityNavigationInfo,
  previewProfilePathTransition,
  resolveLessonScheduleNavigation,
  stripActivityPartSuffix,
  summarizeScheduledWeekProgress,
};

export const LEARNING_PATH_META_VI: Record<
  LearningPath,
  {
    titleVi: string;
    badgeVi: string;
    summaryVi: string;
    switchNoticeVi: string;
  }
> = {
  AI_ENGINEER: {
    titleVi: 'Kỹ sư AI',
    badgeVi: 'Nhánh Kỹ sư AI',
    summaryVi: 'Python → Toán AI → Machine Learning → PyTorch 8GB VRAM → Thị giác máy tính & RAG',
    switchNoticeVi:
      'Đã chuyển lộ trình sang Kỹ sư AI (AI_ENGINEER): lịch học cập nhật theo nhánh Toán AI, Machine Learning, PyTorch và Thị giác máy tính. Toàn bộ tiến độ nền tảng chung và nhánh Phân tích Dữ liệu vẫn được giữ nguyên.',
  },
  DATA_ANALYST: {
    titleVi: 'Chuyên viên Phân tích Dữ liệu',
    badgeVi: 'Nhánh Phân tích Dữ liệu',
    summaryVi:
      'Nền tảng Python, Git, NumPy/Pandas & SQLite chung → SQL JOIN/CTE/Window, KPI & Star Schema, Funnel/Cohort, Power BI & A/B Testing',
    switchNoticeVi:
      'Đã chuyển lộ trình sang Chuyên viên Phân tích Dữ liệu (DATA_ANALYST): lịch học rẽ nhánh từ nền tảng Python/Pandas/SQL chung sang Track DA, Portfolio Case E-Commerce và Cổng Mastery Data Analyst. Toàn bộ tiến độ nhánh Kỹ sư AI vẫn được giữ nguyên.',
  },
};

export function buildScheduleOptionsFromSnapshot(source: ScheduleProfileSource = {}) {
  return buildAdaptiveScheduleOptions(source);
}

export function buildScheduleFromSnapshot(source: ScheduleProfileSource = {}) {
  return buildAdaptiveScheduleFromSnapshot(source);
}

export function formatScheduledActivityTitle(titleVi: string, refId: string): string {
  const partMatch = /__part(\d+)$/.exec(refId);
  const cleaned = titleVi.replace(/__part\d+/g, '').trim();
  if (partMatch && !/phần\s*\d+/i.test(cleaned)) {
    return `${cleaned} (Phần ${partMatch[1]})`;
  }
  return cleaned;
}

export function resolveScheduledActivityHref(refId: string, kind?: string): string {
  const baseId = stripActivityPartSuffix(refId);
  if (kind === 'review' || baseId.startsWith('review-')) {
    return '/notes';
  }
  return getCurriculumActivityHref(baseId);
}

export function normalizeRouteActivityId(rawId: string, canonicalIds?: ReadonlySet<string>): string {
  const base = stripActivityPartSuffix(rawId);
  if (canonicalIds?.has(base)) {
    return base;
  }
  const strippedDashPart = base.replace(/(?:-part-\d+|-p\d+)$/i, '');
  if (strippedDashPart !== base && (!canonicalIds || canonicalIds.has(strippedDashPart))) {
    return strippedDashPart;
  }
  return base;
}

export function buildCoherentPathUpdate(
  current: Pick<UserProfile, 'learningPath' | 'activeCareerTargetId' | 'previousAiCareerTargetId'>,
  nextPath: LearningPath,
): {
  learningPath: LearningPath;
  activeCareerTargetId: string;
  previousAiCareerTargetId?: string;
  previousEffectivePath: LearningPath;
  nextEffectivePath: LearningPath;
  scheduleChanged: boolean;
} {
  const previousEffectivePath = resolveActiveLearningPath(current);
  const rememberedAiTarget =
    current.activeCareerTargetId && current.activeCareerTargetId !== DATA_ANALYST_CAREER_ID
      ? current.activeCareerTargetId
      : current.previousAiCareerTargetId &&
          current.previousAiCareerTargetId !== DATA_ANALYST_CAREER_ID
        ? current.previousAiCareerTargetId
        : DEFAULT_AI_CAREER_ID;
  const activeCareerTargetId =
    nextPath === 'DATA_ANALYST'
      ? DATA_ANALYST_CAREER_ID
      : current.activeCareerTargetId === DATA_ANALYST_CAREER_ID
        ? rememberedAiTarget
        : current.activeCareerTargetId || rememberedAiTarget;
  return {
    learningPath: nextPath,
    activeCareerTargetId,
    previousAiCareerTargetId: rememberedAiTarget,
    previousEffectivePath,
    nextEffectivePath: nextPath,
    scheduleChanged: previousEffectivePath !== nextPath,
  };
}

export function buildCoherentCareerUpdate(
  current: Pick<UserProfile, 'learningPath' | 'activeCareerTargetId'>,
  nextCareerTargetId: string,
): {
  learningPath: LearningPath | undefined;
  activeCareerTargetId: string;
  previousEffectivePath: LearningPath;
  nextEffectivePath: LearningPath;
  scheduleChanged: boolean;
} {
  const previousEffectivePath = resolveActiveLearningPath(current);
  if (nextCareerTargetId === DATA_ANALYST_CAREER_ID) {
    return {
      learningPath: 'DATA_ANALYST',
      activeCareerTargetId: DATA_ANALYST_CAREER_ID,
      previousEffectivePath,
      nextEffectivePath: 'DATA_ANALYST',
      scheduleChanged: previousEffectivePath !== 'DATA_ANALYST',
    };
  }
  const nextLearningPath: LearningPath | undefined =
    previousEffectivePath === 'DATA_ANALYST' || current.learningPath !== undefined
      ? 'AI_ENGINEER'
      : undefined;
  return {
    learningPath: nextLearningPath,
    activeCareerTargetId: nextCareerTargetId,
    previousEffectivePath,
    nextEffectivePath: 'AI_ENGINEER',
    scheduleChanged: previousEffectivePath !== 'AI_ENGINEER',
  };
}
