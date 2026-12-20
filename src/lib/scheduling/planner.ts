import type { DiagnosticResult, LearningPath, UserProfile } from '@/types/domain';
import {
  GRAPH_ASSESSMENTS,
  GRAPH_LESSONS,
  GRAPH_PROJECTS,
  WEEKLY_PLAN,
  type WeeklyActivity,
  type WeekPlanEntry,
} from '@/lib/content/curriculum';
import {
  findActionablePrerequisiteId,
  getCurriculumActivityHref,
  getMissingPrerequisites,
  hasPythonQuickReview,
  PHASE1_QUICK_REVIEW_SKIP_IDS,
} from '@/lib/curriculum/prerequisites';
import {
  evaluateMathStageReadiness,
  sanitizeMathMicroCheckAnswers,
} from '@/lib/diagnostic/mathReadiness';

export const MIN_WEEKLY_BUDGET_MINUTES = 60;
export const MAX_WEEKLY_BUDGET_MINUTES = 420;
export const DEFAULT_AI_CAREER_ID = 'career-fpt-ai-intern';
export const DATA_ANALYST_CAREER_ID = 'career-da-intern';

export const LEARNING_PATH_LABELS_VI: Record<LearningPath, string> = {
  AI_ENGINEER: 'Kỹ sư AI & Thị giác máy tính (AI Engineer)',
  DATA_ANALYST: 'Chuyên viên Phân tích Dữ liệu (Data Analyst)',
};

export interface AdaptiveScheduleOptions {
  diagnostic: DiagnosticResult | null;
  weeklyBudgetMinutes?: number;
  completedRefIds?: ReadonlySet<string>;
  quickReviewCredit?: boolean;
  learningPath?: LearningPath;
  activeCareerTargetId?: string;
  mathMicroCheckAnswers?: Record<string, unknown>;
  includeOptionalExtensions?: boolean;
}

export interface ScheduleProfileSource {
  profile?: Pick<
    UserProfile,
    | 'diagnosticResult'
    | 'weeklyBudgetMinutes'
    | 'learningPath'
    | 'activeCareerTargetId'
    | 'mathMicroCheckAnswers'
    | 'includeOptionalExtensions'
  > | null;
  completedRefIds?: ReadonlySet<string>;
  quickReviewCredit?: boolean;
  overrides?: Partial<AdaptiveScheduleOptions>;
}

export interface UserProfilePatch {
  displayName?: string;
  weeklyBudgetMinutes?: number;
  themePreference?: UserProfile['themePreference'];
  onboardingCompleted?: boolean;
  diagnosticResult?: DiagnosticResult | null;
  learningPath?: LearningPath;
  activeCareerTargetId?: string;
  mathMicroCheckAnswers?: Record<string, number | string>;
  includeOptionalExtensions?: boolean;
}

export interface ProfilePathTransitionPreview {
  previousPath: LearningPath;
  nextPath: LearningPath;
  previousCareerTargetId: string;
  nextCareerTargetId: string;
  scheduleWillChange: boolean;
  noticeVi: string | null;
}

export interface AdaptiveWeekPlan extends WeekPlanEntry {
  adaptationNotesVi: string[];
}

export type ScheduleTerminationReason =
  | 'ACTIONABLE'
  | 'ALL_COMPLETED'
  | 'BLOCKED_PREREQUISITES';

export interface AdaptiveScheduleResult {
  learningPath?: LearningPath;
  weeklyCeilingMinutes: number;
  coreWeeksCount: number;
  totalWeeksCount: number;
  weeks: AdaptiveWeekPlan[];
  nextRecommendedRefId: string | null;
  uncompletedTrackableCount?: number;
  isScheduleCompleted?: boolean;
  terminationReason?: ScheduleTerminationReason;
  blockedNextRefId?: string | null;
}

interface AnchoredReinforcementDrill {
  afterRefId: string;
  fallbackBeforeRefId: string;
  activity: WeeklyActivity;
}

const EXTRA_REINFORCEMENT_DRILLS: Record<string, AnchoredReinforcementDrill[]> = {
  D2_PY_SYNTAX: [
    {
      afterRefId: 'lesson-p01-03',
      fallbackBeforeRefId: 'assess-p01-mastery',
      activity: {
        refId: 'drill-p01-refs-memory',
        kind: 'practice-drill',
        titleVi: 'Luyện tập bổ sung: Tham chiếu Python, Aliasing & Trace tay',
        minutes: 45,
      },
    },
    {
      afterRefId: 'lesson-p01-08',
      fallbackBeforeRefId: 'assess-p01-mastery',
      activity: {
        refId: 'drill-p01-collections-debug',
        kind: 'practice-drill',
        titleVi: 'Luyện tập bổ sung: Slicing, Dict/Set & Debug không AI',
        minutes: 45,
      },
    },
  ],
  D3_CODE_REPAIR: [
    {
      afterRefId: 'lesson-p01-15',
      fallbackBeforeRefId: 'assess-p01-mastery',
      activity: {
        refId: 'drill-p01-traceback-lab',
        kind: 'practice-drill',
        titleVi: 'Luyện tập bổ sung: Giải mã 8 Traceback phổ biến bằng tay',
        minutes: 40,
      },
    },
  ],
  D4_GIT_CLI: [
    {
      afterRefId: 'lesson-p02-04',
      fallbackBeforeRefId: 'assess-p02-mastery',
      activity: {
        refId: 'drill-p02-git-venv',
        kind: 'practice-drill',
        titleVi: 'Luyện tập bổ sung: PowerShell, .venv & Git branch/merge an toàn',
        minutes: 40,
      },
    },
  ],
  D5_MATH_AI: [
    {
      afterRefId: 'lesson-p03-08',
      fallbackBeforeRefId: 'assess-p03-mastery',
      activity: {
        refId: 'drill-p03-vector-grad',
        kind: 'practice-drill',
        titleVi: 'Luyện tập bổ sung: Tích vô hướng, Ma trận & Gradient bằng số',
        minutes: 45,
      },
    },
  ],
  D6_ML_HYGIENE: [
    {
      afterRefId: 'lesson-p04-08',
      fallbackBeforeRefId: 'assess-p04-mastery',
      activity: {
        refId: 'drill-p04-leakage-audit',
        kind: 'practice-drill',
        titleVi: 'Luyện tập bổ sung: Phát hiện Data Leakage & Đánh giá lệch lớp',
        minutes: 40,
      },
    },
  ],
  D7_TECH_ENGLISH: [
    {
      afterRefId: 'lesson-eng-02',
      fallbackBeforeRefId: 'lesson-eng-04',
      activity: {
        refId: 'drill-eng-glossary',
        kind: 'practice-drill',
        titleVi: 'Luyện tập bổ sung: Đọc 15 thông báo lỗi & Glossary Anh-Việt',
        minutes: 30,
      },
    },
  ],
};

const DA_REINFORCEMENT_DRILLS: Record<string, AnchoredReinforcementDrill[]> = {
  D4_GIT_CLI: EXTRA_REINFORCEMENT_DRILLS.D4_GIT_CLI!,
  D2_PY_SYNTAX: EXTRA_REINFORCEMENT_DRILLS.D2_PY_SYNTAX!,
  D3_CODE_REPAIR: EXTRA_REINFORCEMENT_DRILLS.D3_CODE_REPAIR!,
  D7_TECH_ENGLISH: [
    {
      afterRefId: 'lesson-eng-02',
      fallbackBeforeRefId: 'lesson-eng-04',
      activity: {
        refId: 'drill-eng-glossary',
        kind: 'practice-drill',
        titleVi: 'Luyện tập bổ sung: Đọc 15 thông báo lỗi & Glossary Anh-Việt',
        minutes: 30,
      },
    },
  ],
  D6_ML_HYGIENE: [
    {
      afterRefId: 'lesson-da-02',
      fallbackBeforeRefId: 'assess-da-mastery',
      activity: {
        refId: 'drill-da-sql-join-grain',
        kind: 'practice-drill',
        titleVi: 'Bài bù DA (35p): Kiểm toán bẫy nhân bản dòng JOIN 1-N, NULL & Hoàn tiền',
        minutes: 35,
      },
    },
  ],
  D5_MATH_AI: [
    {
      afterRefId: 'lesson-da-07',
      fallbackBeforeRefId: 'assess-da-mastery',
      activity: {
        refId: 'drill-da-ab-stats',
        kind: 'practice-drill',
        titleVi: 'Bài bù Thống kê DA (30p): Cỡ mẫu, Khoảng tin cậy 95% & Lỗi Peeking A/B Test',
        minutes: 30,
      },
    },
  ],
};

function sanitizeWeeklyCeiling(rawBudget?: number): number {
  if (typeof rawBudget !== 'number' || !Number.isFinite(rawBudget)) {
    return MAX_WEEKLY_BUDGET_MINUTES;
  }
  return Math.min(
    MAX_WEEKLY_BUDGET_MINUTES,
    Math.max(MIN_WEEKLY_BUDGET_MINUTES, Math.round(rawBudget)),
  );
}

export function stripActivityPartSuffix(refId: string): string {
  return refId.split('__part')[0] ?? refId;
}

export function resolveActiveLearningPath(
  options?: {
    learningPath?: LearningPath;
    activeCareerTargetId?: string;
  } | null,
): LearningPath {
  if (!options) {
    return 'AI_ENGINEER';
  }
  if (options.learningPath === 'DATA_ANALYST' || options.learningPath === 'AI_ENGINEER') {
    return options.learningPath;
  }
  if (options.activeCareerTargetId === DATA_ANALYST_CAREER_ID) {
    return 'DATA_ANALYST';
  }
  return 'AI_ENGINEER';
}

/**
 * Single typed schedule-options builder for all FE routes (`/dashboard`, `/roadmap`, `/learn`,
 * `/learn/[lessonId]`, `/settings`, `/onboarding`).
 *
 * CRITICAL LEGACY RULE: Never injects a premature `'AI_ENGINEER'` fallback when `profile.learningPath`
 * is `undefined`, so legacy profiles with `activeCareerTargetId: 'career-da-intern'` resolve cleanly
 * to `'DATA_ANALYST'`.
 */
export function buildAdaptiveScheduleOptions(
  source: ScheduleProfileSource = {},
): AdaptiveScheduleOptions {
  const profile = source.profile ?? null;
  const overrides = source.overrides ?? {};
  return {
    diagnostic:
      overrides.diagnostic !== undefined
        ? overrides.diagnostic
        : (profile?.diagnosticResult ?? null),
    weeklyBudgetMinutes:
      overrides.weeklyBudgetMinutes ?? profile?.weeklyBudgetMinutes ?? MAX_WEEKLY_BUDGET_MINUTES,
    completedRefIds: overrides.completedRefIds ?? source.completedRefIds,
    quickReviewCredit: overrides.quickReviewCredit ?? source.quickReviewCredit,
    learningPath:
      'learningPath' in overrides ? overrides.learningPath : profile?.learningPath,
    activeCareerTargetId:
      'activeCareerTargetId' in overrides
        ? overrides.activeCareerTargetId
        : profile?.activeCareerTargetId,
    mathMicroCheckAnswers:
      'mathMicroCheckAnswers' in overrides
        ? overrides.mathMicroCheckAnswers
        : profile?.mathMicroCheckAnswers,
    includeOptionalExtensions:
      'includeOptionalExtensions' in overrides
        ? overrides.includeOptionalExtensions
        : profile?.includeOptionalExtensions,
  };
}

export function buildAdaptiveScheduleFromSnapshot(
  source: ScheduleProfileSource = {},
): AdaptiveScheduleResult {
  return buildAdaptiveSchedule(buildAdaptiveScheduleOptions(source));
}

function resolveCoherentPathAndCareer(
  current: Pick<UserProfile, 'learningPath' | 'activeCareerTargetId'>,
  patch: Pick<UserProfilePatch, 'learningPath' | 'activeCareerTargetId'>,
): { learningPath: LearningPath | undefined; activeCareerTargetId: string } {
  const currentEffectivePath = resolveActiveLearningPath(current);
  const careerChanged =
    patch.activeCareerTargetId !== undefined &&
    patch.activeCareerTargetId !== current.activeCareerTargetId;
  const pathChanged =
    patch.learningPath !== undefined && patch.learningPath !== currentEffectivePath;

  if (!careerChanged && !pathChanged) {
    // Non-path updates (e.g. themePreference, displayName, weeklyBudgetMinutes, mathMicroCheckAnswers)
    // MUST NEVER mutate `learningPath` or overwrite a legacy `career-da-intern` profile with AI defaults!
    if (current.learningPath === undefined) {
      if (
        patch.learningPath !== undefined &&
        patch.activeCareerTargetId === undefined &&
        ((patch.learningPath === 'DATA_ANALYST' &&
          current.activeCareerTargetId === DATA_ANALYST_CAREER_ID) ||
          (patch.learningPath === 'AI_ENGINEER' &&
            current.activeCareerTargetId !== DATA_ANALYST_CAREER_ID))
      ) {
        return {
          learningPath: patch.learningPath,
          activeCareerTargetId: current.activeCareerTargetId,
        };
      }
      return {
        learningPath: undefined,
        activeCareerTargetId: current.activeCareerTargetId,
      };
    }
    return {
      learningPath: current.learningPath,
      activeCareerTargetId: current.activeCareerTargetId,
    };
  }

  if (pathChanged && !careerChanged) {
    const nextPath = patch.learningPath!;
    const nextCareer =
      nextPath === 'DATA_ANALYST'
        ? DATA_ANALYST_CAREER_ID
        : current.activeCareerTargetId === DATA_ANALYST_CAREER_ID
          ? DEFAULT_AI_CAREER_ID
          : current.activeCareerTargetId;
    return { learningPath: nextPath, activeCareerTargetId: nextCareer };
  }

  if (careerChanged && !pathChanged) {
    const nextCareer = patch.activeCareerTargetId!;
    const nextPath: LearningPath =
      nextCareer === DATA_ANALYST_CAREER_ID ? 'DATA_ANALYST' : 'AI_ENGINEER';
    return { learningPath: nextPath, activeCareerTargetId: nextCareer };
  }

  // Both changed in the same submission: ensure zero contradictory pairs
  const nextPath = patch.learningPath!;
  const candidateCareer = patch.activeCareerTargetId!;
  const isConsistent =
    (nextPath === 'DATA_ANALYST' && candidateCareer === DATA_ANALYST_CAREER_ID) ||
    (nextPath === 'AI_ENGINEER' && candidateCareer !== DATA_ANALYST_CAREER_ID);
  const nextCareer = isConsistent
    ? candidateCareer
    : nextPath === 'DATA_ANALYST'
      ? DATA_ANALYST_CAREER_ID
      : DEFAULT_AI_CAREER_ID;
  return { learningPath: nextPath, activeCareerTargetId: nextCareer };
}

export function previewProfilePathTransition(
  current: Pick<UserProfile, 'learningPath' | 'activeCareerTargetId'> | null | undefined,
  patch: Pick<UserProfilePatch, 'learningPath' | 'activeCareerTargetId'>,
): ProfilePathTransitionPreview {
  const base = current ?? {
    learningPath: undefined,
    activeCareerTargetId: DEFAULT_AI_CAREER_ID,
  };
  const previousPath = resolveActiveLearningPath(base);
  const resolved = resolveCoherentPathAndCareer(base, patch);
  const nextPath = resolveActiveLearningPath(resolved);
  const scheduleWillChange = previousPath !== nextPath;
  const noticeVi = scheduleWillChange
    ? nextPath === 'DATA_ANALYST'
      ? 'Lịch học sẽ chuyển sang lộ trình Chuyên viên Phân tích Dữ liệu (Data Analyst): giữ nguyên 100% tiến độ nền tảng Python/Pandas/SQL chung và tiến độ nhánh AI đã học.'
      : 'Lịch học sẽ chuyển sang lộ trình Kỹ sư AI (AI Engineer): giữ nguyên 100% tiến độ nền tảng chung và tiến độ nhánh Data Analyst đã học.'
    : null;

  return {
    previousPath,
    nextPath,
    previousCareerTargetId: base.activeCareerTargetId,
    nextCareerTargetId: resolved.activeCareerTargetId,
    scheduleWillChange,
    noticeVi,
  };
}

/**
 * Pure coherent `UserProfile` updater that prevents contradictory `(learningPath, activeCareerTargetId)`
 * pairs and protects legacy `career-da-intern` profiles during non-path updates (such as theme toggles).
 */
export function applyCoherentProfileUpdate(
  current: UserProfile,
  patch: UserProfilePatch,
  nowIso: string = new Date().toISOString(),
): UserProfile {
  const coherent = resolveCoherentPathAndCareer(current, patch);
  const nextDisplayName =
    patch.displayName !== undefined
      ? patch.displayName.trim() || current.displayName
      : current.displayName;
  const nextBudget =
    patch.weeklyBudgetMinutes !== undefined
      ? sanitizeWeeklyCeiling(patch.weeklyBudgetMinutes)
      : current.weeklyBudgetMinutes;
  const nextMathAnswers =
    patch.mathMicroCheckAnswers !== undefined
      ? sanitizeMathMicroCheckAnswers(patch.mathMicroCheckAnswers)
      : current.mathMicroCheckAnswers;

  const updated: UserProfile = {
    ...current,
    displayName: nextDisplayName,
    weeklyBudgetMinutes: nextBudget,
    activeCareerTargetId: coherent.activeCareerTargetId,
    themePreference: patch.themePreference ?? current.themePreference,
    onboardingCompleted: patch.onboardingCompleted ?? current.onboardingCompleted,
    diagnosticResult:
      patch.diagnosticResult !== undefined ? patch.diagnosticResult : current.diagnosticResult,
    ...(nextMathAnswers !== undefined ? { mathMicroCheckAnswers: nextMathAnswers } : {}),
    ...(patch.includeOptionalExtensions !== undefined
      ? { includeOptionalExtensions: patch.includeOptionalExtensions }
      : current.includeOptionalExtensions !== undefined
        ? { includeOptionalExtensions: current.includeOptionalExtensions }
        : {}),
    updatedAt: nowIso,
  };

  if (coherent.learningPath !== undefined) {
    updated.learningPath = coherent.learningPath;
  } else {
    delete updated.learningPath;
  }

  return updated;
}

const MAX_SPLIT_PARTS_PER_ACTIVITY = 64;

function sanitizePositiveActivityMinutes(refId: string, rawMinutes: number): number {
  const baseId = stripActivityPartSuffix(refId);
  const canonicalNode =
    GRAPH_LESSONS.find((l) => l.id === baseId) ??
    GRAPH_ASSESSMENTS.find((a) => a.id === baseId) ??
    GRAPH_PROJECTS.find((p) => p.id === baseId);
  const fallback =
    canonicalNode && Number.isFinite(canonicalNode.estMinutes) && canonicalNode.estMinutes > 0
      ? Math.max(1, Math.round(canonicalNode.estMinutes))
      : 30;
  if (typeof rawMinutes !== 'number' || !Number.isFinite(rawMinutes) || rawMinutes <= 0) {
    return fallback;
  }
  return Math.min(MAX_WEEKLY_BUDGET_MINUTES * 8, Math.max(1, Math.round(rawMinutes)));
}

function coalesceAdjacentSplitActivities(items: readonly WeeklyActivity[]): WeeklyActivity[] {
  const coalesced: WeeklyActivity[] = [];
  for (const raw of items) {
    if (!raw || typeof raw.refId !== 'string' || raw.refId.trim().length === 0) continue;
    const baseId = stripActivityPartSuffix(raw.refId);
    const safeMinutes = sanitizePositiveActivityMinutes(baseId, raw.minutes);
    const cleanTitle = raw.titleVi.replace(/\s*\(Phần \d+(?:\/\d+)?\)$/, '').trim() || baseId;
    const prev = coalesced[coalesced.length - 1];
    if (prev && prev.kind === raw.kind && stripActivityPartSuffix(prev.refId) === baseId) {
      prev.minutes += safeMinutes;
      prev.refId = baseId;
      prev.titleVi = cleanTitle;
    } else {
      coalesced.push({
        refId: baseId,
        kind: raw.kind,
        titleVi: cleanTitle,
        minutes: safeMinutes,
      });
    }
  }
  return coalesced;
}

function splitOversizedActivities(
  items: WeeklyActivity[],
  maxChunkMinutes: number,
): WeeklyActivity[] {
  const safeCap = Math.max(30, Math.floor(Number.isFinite(maxChunkMinutes) ? maxChunkMinutes : 30));
  const result: WeeklyActivity[] = [];

  for (const item of items) {
    if (!item || typeof item.refId !== 'string' || item.refId.trim().length === 0) continue;
    const safeTotal = sanitizePositiveActivityMinutes(item.refId, item.minutes);
    if (safeTotal <= safeCap) {
      result.push({ ...item, minutes: safeTotal });
      continue;
    }
    const parts = Math.min(MAX_SPLIT_PARTS_PER_ACTIVITY, Math.ceil(safeTotal / safeCap));
    let remaining = safeTotal;
    for (let idx = 1; idx <= parts; idx++) {
      const partMins = idx === parts ? Math.max(1, remaining) : Math.min(safeCap, remaining);
      remaining = Math.max(0, remaining - partMins);
      result.push({
        refId: `${item.refId}__part${idx}`,
        kind: item.kind,
        titleVi: `${item.titleVi} (Phần ${idx}/${parts})`,
        minutes: partMins,
      });
    }
  }
  return result;
}

function renumberMultiPartActivitiesAcrossWeeks(weeks: AdaptiveWeekPlan[]): AdaptiveWeekPlan[] {
  const countsByBase = new Map<string, number>();
  for (const wk of weeks) {
    for (const act of wk.activities) {
      if (act.kind === 'review') continue;
      const baseId = act.refId.split('__part')[0] ?? act.refId;
      countsByBase.set(baseId, (countsByBase.get(baseId) ?? 0) + 1);
    }
  }
  const nextIdxByBase = new Map<string, number>();
  return weeks.map((wk) => ({
    ...wk,
    activities: wk.activities.map((act) => {
      if (act.kind === 'review') return act;
      const baseId = act.refId.split('__part')[0] ?? act.refId;
      const totalParts = countsByBase.get(baseId) ?? 1;
      const hasExplicitSplit = act.refId.includes('__part');
      if (totalParts <= 1 && !hasExplicitSplit) return act;
      // Preserve untouched canonical 420m baseline refId when no __part suffix was generated
      if (!hasExplicitSplit && wk.maxAllowedMinutes === MAX_WEEKLY_BUDGET_MINUTES) return act;
      const idx = (nextIdxByBase.get(baseId) ?? 0) + 1;
      nextIdxByBase.set(baseId, idx);
      const cleanTitle = act.titleVi.replace(/\s*\(Phần \d+\/\d+\)$/, '');
      return {
        ...act,
        refId: `${baseId}__part${idx}`,
        titleVi: `${cleanTitle} (Phần ${idx}/${totalParts})`,
      };
    }),
  }));
}

function recalcWeekTotals(
  weekNum: number,
  segment: string,
  focusPhase: string,
  titleVi: string,
  activities: WeeklyActivity[],
  maxAllowed: number,
  notes: string[],
): AdaptiveWeekPlan {
  const totalMinutes = activities.reduce((acc, a) => acc + a.minutes, 0);
  const reviewMinutes = activities
    .filter((a) => a.kind === 'review')
    .reduce((acc, a) => acc + a.minutes, 0);
  const lessonCount = activities.filter((a) => a.kind === 'lesson').length;

  return {
    week: weekNum,
    segment,
    focusPhase,
    titleVi,
    activities,
    maxAllowedMinutes: maxAllowed,
    totalMinutes,
    reviewMinutes,
    lessonCount,
    adaptationNotesVi: notes,
  };
}

function packSegmentWeeks(options: {
  activities: WeeklyActivity[];
  startWeek: number;
  segment: 'core-12w' | 'extension-post-w12';
  ceiling: number;
  baseWeeks: WeekPlanEntry[];
  hasExtras: boolean;
  defaultFocusPhase: string;
  fallbackTitleSuffix?: string;
}): AdaptiveWeekPlan[] {
  const {
    activities,
    startWeek,
    segment,
    ceiling,
    baseWeeks,
    hasExtras,
    defaultFocusPhase,
    fallbackTitleSuffix,
  } = options;

  const minReview =
    ceiling >= 120
      ? hasExtras
        ? Math.min(45, Math.max(25, Math.round(ceiling * 0.12)))
        : 25
      : Math.max(15, Math.round(ceiling * 0.25));
  const targetReview =
    ceiling >= 120 ? Math.min(45, Math.max(minReview, Math.round(ceiling * 0.13))) : minReview;
  const maxStudyBudget =
    hasExtras && segment === 'core-12w'
      ? Math.max(30, ceiling - Math.max(targetReview, Math.min(55, Math.round(ceiling * 0.25))))
      : Math.max(30, ceiling - minReview);

  const normalizedQueue = splitOversizedActivities(activities, maxStudyBudget);
  const packed: AdaptiveWeekPlan[] = [];
  let cursor = 0;
  let localIdx = 0;

  while (cursor < normalizedQueue.length) {
    const weekActivities: WeeklyActivity[] = [];
    let studyMinutes = 0;

    while (cursor < normalizedQueue.length) {
      const nextAct = normalizedQueue[cursor];
      if (!nextAct) {
        cursor += 1;
        continue;
      }
      if (studyMinutes > 0 && studyMinutes + nextAct.minutes > maxStudyBudget) {
        break;
      }
      weekActivities.push(nextAct);
      studyMinutes += nextAct.minutes;
      cursor += 1;
    }

    const remainingBudget = Math.max(0, ceiling - studyMinutes);
    const reviewMinutes = Math.min(
      remainingBudget,
      ceiling >= 120
        ? Math.max(minReview, Math.min(45, remainingBudget))
        : Math.max(minReview, remainingBudget),
    );
    const weekNumber = startWeek + localIdx;

    weekActivities.push({
      refId: `review-w${String(weekNumber).padStart(2, '0')}`,
      kind: 'review',
      titleVi: `Ôn tập chủ động & Spaced Review Tuần ${weekNumber}`,
      minutes: reviewMinutes,
    });

    const baseRef = baseWeeks[Math.min(localIdx, Math.max(0, baseWeeks.length - 1))];
    const focusPhase =
      localIdx < baseWeeks.length && baseRef ? baseRef.focusPhase : defaultFocusPhase;
    const baseTitleSuffix =
      localIdx < baseWeeks.length && baseRef
        ? baseRef.titleVi.replace(/^Tuần \d+:\s*/, '')
        : fallbackTitleSuffix ??
          (segment === 'core-12w'
            ? 'Hoàn thiện Core Path & Portfolio Project 1'
            : 'Mở rộng Nghiên cứu & Portfolio');

    const notes: string[] = [];
    if (weekActivities.some((a) => a.kind === 'practice-drill')) {
      notes.push(
        'Đã xếp bài luyện tập tăng cường / bài bù đúng trọng tâm ngay sau các bài học nền tảng tương ứng.',
      );
    }
    if (segment === 'core-12w' && weekNumber > 12) {
      notes.push(`Mở rộng lộ trình mượt để không vượt trần ${ceiling} phút/tuần.`);
    }

    packed.push(
      recalcWeekTotals(
        weekNumber,
        segment,
        focusPhase,
        `Tuần ${weekNumber}: ${baseTitleSuffix}`,
        weekActivities,
        ceiling,
        notes,
      ),
    );
    localIdx += 1;
  }

  return packed;
}

/**
 * Builds the canonical Data Analyst baseline weekly plan dynamically from the active curriculum graph
 * so it reuses 100% of shared foundation progress (`phase-00`, `phase-01`, `phase-02`, core `track-b` readings)
 * and branches directly into `track-da`, `proj-4-da-ecommerce`, and `assess-da-mastery` WITHOUT requiring
 * PyTorch, Deep Learning, Computer Vision, or LLM phases.
 */
function buildDataAnalystBaseActivities(): {
  coreActivities: WeeklyActivity[];
  coreBaseWeeks: WeekPlanEntry[];
} {
  const SHARED_FOUNDATION_PREFIXES = ['assess-diag-00', 'lesson-p00-', 'lesson-p01-', 'lesson-p02-'];
  const SHARED_EXACT_IDS = new Set([
    'mini-p01-cli-tracker',
    'assess-p01-mastery',
    'mini-p02-data-cleaner',
    'assess-p02-mastery',
    'lesson-eng-01',
    'lesson-eng-02',
    'lesson-eng-03',
    'lesson-eng-04',
    'lesson-eng-08',
  ]);

  const seenFoundationRefs = new Set<string>();
  const foundationActivities: WeeklyActivity[] = [];

  for (const w of WEEKLY_PLAN.weeks) {
    for (const act of w.activities) {
      if (act.kind === 'review') continue;
      const baseId = act.refId.split('__part')[0] ?? act.refId;
      const isShared =
        SHARED_EXACT_IDS.has(baseId) ||
        SHARED_FOUNDATION_PREFIXES.some((prefix) => baseId.startsWith(prefix));
      if (!isShared || seenFoundationRefs.has(baseId)) continue;

      // Aggregate full duration if an activity was split across weeks in WEEKLY_PLAN
      const fullNode =
        GRAPH_LESSONS.find((l) => l.id === baseId) ??
        GRAPH_ASSESSMENTS.find((a) => a.id === baseId) ??
        GRAPH_PROJECTS.find((p) => p.id === baseId);
      seenFoundationRefs.add(baseId);
      foundationActivities.push({
        refId: baseId,
        kind: act.kind,
        titleVi: fullNode?.titleVi ?? act.titleVi.replace(/\s*\(Phần \d+\/\d+\)$/, ''),
        minutes: fullNode?.estMinutes ?? act.minutes,
      });
    }
  }

  const daLessons = GRAPH_LESSONS.filter((l) => l.phaseId === 'track-da');
  const daProjects = GRAPH_PROJECTS.filter((p) => p.phaseId === 'track-da');
  const daAssessments = GRAPH_ASSESSMENTS.filter((a) => a.phaseId === 'track-da');

  const daBranchActivities: WeeklyActivity[] = [
    ...daLessons.map((l) => ({
      refId: l.id,
      kind: 'lesson',
      titleVi: l.titleVi,
      minutes: l.estMinutes,
    })),
    ...daProjects.map((p) => ({
      refId: p.id,
      kind: p.kind,
      titleVi: p.titleVi,
      minutes: p.estMinutes,
    })),
    ...daAssessments.map((a) => ({
      refId: a.id,
      kind: 'assessment',
      titleVi: a.titleVi,
      minutes: a.estMinutes,
    })),
  ];

  const allDaActivities = [...foundationActivities, ...daBranchActivities];
  const syntheticBaseWeeks: WeekPlanEntry[] = [
    {
      week: 1,
      segment: 'core-12w',
      focusPhase: 'phase-00 / phase-01',
      titleVi: 'Tuần 1: Chẩn đoán & Phục hồi Python từ nền C++ (Nền tảng chung AI & DA)',
      activities: [],
      maxAllowedMinutes: 420,
      totalMinutes: 0,
      reviewMinutes: 0,
      lessonCount: 0,
    },
    {
      week: 2,
      segment: 'core-12w',
      focusPhase: 'phase-01',
      titleVi: 'Tuần 2: Cấu trúc dữ liệu Python, Hàm & Bẫy tham chiếu',
      activities: [],
      maxAllowedMinutes: 420,
      totalMinutes: 0,
      reviewMinutes: 0,
      lessonCount: 0,
    },
    {
      week: 3,
      segment: 'core-12w',
      focusPhase: 'phase-01',
      titleVi: 'Tuần 3: Đọc/ghi tệp, JSON, Gỡ lỗi Traceback & Mini-Project 1',
      activities: [],
      maxAllowedMinutes: 420,
      totalMinutes: 0,
      reviewMinutes: 0,
      lessonCount: 0,
    },
    {
      week: 4,
      segment: 'core-12w',
      focusPhase: 'phase-02',
      titleVi: 'Tuần 4: PowerShell, Git, .venv, NumPy & Pandas nền tảng',
      activities: [],
      maxAllowedMinutes: 420,
      totalMinutes: 0,
      reviewMinutes: 0,
      lessonCount: 0,
    },
    {
      week: 5,
      segment: 'core-12w',
      focusPhase: 'phase-02',
      titleVi: 'Tuần 5: Trực quan hóa, Làm sạch dữ liệu, SQLite & Mini-Project 2',
      activities: [],
      maxAllowedMinutes: 420,
      totalMinutes: 0,
      reviewMinutes: 0,
      lessonCount: 0,
    },
    {
      week: 6,
      segment: 'core-12w',
      focusPhase: 'track-da',
      titleVi: 'Tuần 6: Rẽ nhánh Data Analyst — Grain dữ liệu, Bẫy JOIN 1-N, CTE & Window Functions',
      activities: [],
      maxAllowedMinutes: 420,
      totalMinutes: 0,
      reviewMinutes: 0,
      lessonCount: 0,
    },
    {
      week: 7,
      segment: 'core-12w',
      focusPhase: 'track-da',
      titleVi: 'Tuần 7: Power Query/Pandas nâng cao, Hệ thống KPI, Star Schema & Funnel/Cohort',
      activities: [],
      maxAllowedMinutes: 420,
      totalMinutes: 0,
      reviewMinutes: 0,
      lessonCount: 0,
    },
    {
      week: 8,
      segment: 'core-12w',
      focusPhase: 'track-da',
      titleVi: 'Tuần 8: Kiểm định A/B Testing, Thiết kế Dashboard Power BI & Bản ghi nhớ quyết định',
      activities: [],
      maxAllowedMinutes: 420,
      totalMinutes: 0,
      reviewMinutes: 0,
      lessonCount: 0,
    },
    {
      week: 9,
      segment: 'core-12w',
      focusPhase: 'track-da',
      titleVi: 'Tuần 9: Portfolio Case E-Commerce Analytics & Cổng Mastery Data Analyst',
      activities: [],
      maxAllowedMinutes: 420,
      totalMinutes: 0,
      reviewMinutes: 0,
      lessonCount: 0,
    },
  ];

  return { coreActivities: allDaActivities, coreBaseWeeks: syntheticBaseWeeks };
}

function injectAnchoredDrills(
  sourceActivities: readonly WeeklyActivity[],
  pendingDrills: readonly AnchoredReinforcementDrill[],
  quickReviewPhase1: boolean,
): WeeklyActivity[] {
  const insertedDrillIds = new Set<string>();
  const out: WeeklyActivity[] = [];

  for (const act of sourceActivities) {
    if (act.kind === 'review') continue;
    if (quickReviewPhase1 && PHASE1_QUICK_REVIEW_SKIP_IDS.has(act.refId)) {
      continue;
    }

    for (const drill of pendingDrills) {
      if (
        !insertedDrillIds.has(drill.activity.refId) &&
        drill.fallbackBeforeRefId === act.refId
      ) {
        out.push({ ...drill.activity });
        insertedDrillIds.add(drill.activity.refId);
      }
    }

    out.push({ ...act });

    for (const drill of pendingDrills) {
      if (!insertedDrillIds.has(drill.activity.refId) && drill.afterRefId === act.refId) {
        out.push({ ...drill.activity });
        insertedDrillIds.add(drill.activity.refId);
      }
    }
  }

  for (const drill of pendingDrills) {
    if (!insertedDrillIds.has(drill.activity.refId)) {
      out.push({ ...drill.activity });
      insertedDrillIds.add(drill.activity.refId);
    }
  }
  return out;
}

/**
 * Generates a personalized weekly roadmap strictly preserving `<= weeklyBudgetMinutes` (`60..420m/wk`)
 * and structured spaced review across ALL weeks (`>= 25m/wk` for budgets `>= 120m`, `>= 15m/wk` below `120m`).
 *
 * Supports both:
 * - `AI_ENGINEER` (default — 100% backward-compatible with V3 baseline users and tests)
 * - `DATA_ANALYST` (activated via `learningPath: 'DATA_ANALYST'` or `activeCareerTargetId: 'career-da-intern'`),
 *   reusing shared Phase 0–2 + Track B foundation progress without double-counting weekly budgets or requiring DL/LLM.
 */
export function buildAdaptiveSchedule(options: AdaptiveScheduleOptions): AdaptiveScheduleResult {
  const ceiling = sanitizeWeeklyCeiling(options.weeklyBudgetMinutes);
  const rawCompleted = options.completedRefIds;
  const diagnostic = options.diagnostic;
  const quickReviewPhase1 = options.quickReviewCredit ?? hasPythonQuickReview(diagnostic);
  const completed = new Set<string>();
  if (rawCompleted && typeof rawCompleted[Symbol.iterator] === 'function') {
    for (const id of rawCompleted) {
      if (typeof id === 'string' && id.trim().length > 0) {
        completed.add(id);
      }
    }
  }
  if (quickReviewPhase1 && (options.quickReviewCredit === true || completed.has('assess-diag-00'))) {
    for (const skipId of PHASE1_QUICK_REVIEW_SKIP_IDS) {
      completed.add(skipId);
    }
  }
  const activePath = resolveActiveLearningPath({
    learningPath: options.learningPath,
    activeCareerTargetId: options.activeCareerTargetId,
  });

  // Evaluate targeted stage math micro-checks (only injects targeted 30m drills when explicit micro-check fails)
  const sanitizedMathAnswers = sanitizeMathMicroCheckAnswers(options.mathMicroCheckAnswers);
  const hasExplicitMathChecks = Object.keys(sanitizedMathAnswers).length > 0;
  const mathEval = hasExplicitMathChecks
    ? evaluateMathStageReadiness({
        diagnostic,
        microCheckAnswers: sanitizedMathAnswers,
        learningPath: activePath,
      })
    : null;

  if (activePath === 'DATA_ANALYST') {
    const { coreActivities: daBaseActivities, coreBaseWeeks: daBaseWeeks } =
      buildDataAnalystBaseActivities();

    const pendingDaDrills: AnchoredReinforcementDrill[] = [];
    if (diagnostic && diagnostic.placements && typeof diagnostic.placements === 'object') {
      for (const [domain, placement] of Object.entries(diagnostic.placements)) {
        if (placement === 'EXTRA_PRACTICE') {
          for (const item of DA_REINFORCEMENT_DRILLS[domain] ?? []) {
            pendingDaDrills.push({
              afterRefId: item.afterRefId,
              fallbackBeforeRefId: item.fallbackBeforeRefId,
              activity: { ...item.activity },
            });
          }
        }
      }
    }
    if (mathEval) {
      for (const rem of mathEval.requiredRemedials) {
        if (rem.stage === 'MATH_PROB_STATS' && (mathEval.stageAnsweredCounts[rem.stage] ?? 0) > 0) {
          pendingDaDrills.push({
            afterRefId: rem.daAfterRefId ?? 'lesson-da-05',
            fallbackBeforeRefId: rem.daFallbackBeforeRefId ?? 'lesson-da-07',
            activity: { ...rem.activity },
          });
        }
      }
    }

    const daQueue = injectAnchoredDrills(daBaseActivities, pendingDaDrills, quickReviewPhase1);
    const packedDaWeeks = packSegmentWeeks({
      activities: daQueue,
      startWeek: 1,
      segment: 'core-12w',
      ceiling,
      baseWeeks: daBaseWeeks,
      hasExtras: pendingDaDrills.length > 0,
      defaultFocusPhase: 'track-da',
      fallbackTitleSuffix: 'Hoàn thiện Portfolio Case Data Analyst & Sẵn sàng Ứng tuyển Thực tập',
    }).map((wk) => {
      const studyIds = wk.activities
        .filter((a) => a.kind !== 'review')
        .map((a) => a.refId.split('__part')[0] ?? a.refId);
      const hasP00P01 = studyIds.some((id) => id.includes('-p00-') || id.includes('-p01-') || id === 'assess-diag-00');
      const hasP02 = studyIds.some((id) => id.includes('-p02-'));
      const hasDaProj = studyIds.some((id) => id === 'proj-4-da-ecommerce' || id === 'assess-da-mastery');
      const hasDaLesson = studyIds.some((id) => id.startsWith('lesson-da-') || id.startsWith('drill-da-'));
      let focusPhase = wk.focusPhase;
      let label = 'Nền tảng Python & Tư duy Dữ liệu';
      if (hasP00P01 && hasP02) {
        focusPhase = 'phase-01 / phase-02';
        label = 'Hoàn tất Cổng Python Phase 1 & Khởi động Git/NumPy/Pandas';
      } else if (hasP00P01) {
        focusPhase = 'phase-00 / phase-01';
        label = wk.week === 1
          ? 'Chẩn đoán & Phục hồi Python từ nền C++ (Nền tảng chung AI & DA)'
          : 'Cấu trúc dữ liệu Python, Tệp UTF-8, Traceback & Kiểm thử';
      } else if (hasP02 && hasDaLesson) {
        focusPhase = 'phase-02 / track-da';
        label = 'Làm sạch dữ liệu, SQLite, Cổng Phase 2 & Rẽ nhánh Grain Data Analyst';
      } else if (hasP02) {
        focusPhase = 'phase-02';
        label = 'PowerShell/Git/.venv, Pandas, Trực quan hóa & SQLite nền tảng';
      } else if (hasDaProj && hasDaLesson) {
        focusPhase = 'track-da';
        label = 'Thống kê A/B, Bản ghi nhớ Quyết định & Khởi động Portfolio Case E-Commerce';
      } else if (hasDaProj) {
        focusPhase = 'track-da';
        label = 'Portfolio Project 4 (Case E-Commerce) & Cổng Mastery Data Analyst';
      } else if (hasDaLesson) {
        focusPhase = 'track-da';
        label = 'Chuyên sâu Data Analyst — SQL CTE/Window, Star Schema/DAX, Cohort & A/B Test';
      }
      return {
        ...wk,
        focusPhase,
        titleVi: `Tuần ${wk.week}: ${label}`,
      };
    });

    if (packedDaWeeks[0]) {
      packedDaWeeks[0].adaptationNotesVi.unshift(
        'Nhánh học: Data Analyst thực chiến — tái sử dụng 100% tiến độ nền tảng Python/Pandas/SQL chung, không bắt buộc học Deep Learning/LLM.',
      );
      if (quickReviewPhase1) {
        packedDaWeeks[0].adaptationNotesVi.push(
          'Python đạt QUICK_REVIEW: rút gọn bài cơ bản Phase 1 (p01-01..08), bắt đầu từ p01-09.',
        );
      }
    }

    const daSelection = selectNextRecommendedFromWeeks(packedDaWeeks, completed);

    return {
      learningPath: 'DATA_ANALYST',
      weeklyCeilingMinutes: ceiling,
      coreWeeksCount: packedDaWeeks.length,
      totalWeeksCount: packedDaWeeks.length,
      weeks: packedDaWeeks,
      nextRecommendedRefId: daSelection.nextRecommendedRefId,
      uncompletedTrackableCount: daSelection.uncompletedTrackableCount,
      isScheduleCompleted: daSelection.uncompletedTrackableCount === 0,
      terminationReason: daSelection.terminationReason,
      blockedNextRefId: daSelection.blockedNextRefId,
    };
  }

  // Default AI_ENGINEER path
  const coreBaseWeeks = WEEKLY_PLAN.weeks.filter((w) => w.segment === 'core-12w');
  const extensionWeeks = WEEKLY_PLAN.weeks.filter((w) => w.segment !== 'core-12w');

  const pendingDrills: AnchoredReinforcementDrill[] = [];
  if (diagnostic && diagnostic.placements && typeof diagnostic.placements === 'object') {
    for (const [domain, placement] of Object.entries(diagnostic.placements)) {
      if (placement === 'EXTRA_PRACTICE') {
        const specList = EXTRA_REINFORCEMENT_DRILLS[domain] ?? [];
        for (const item of specList) {
          pendingDrills.push({
            afterRefId: item.afterRefId,
            fallbackBeforeRefId: item.fallbackBeforeRefId,
            activity: { ...item.activity },
          });
        }
      }
    }
  }
  if (mathEval) {
    for (const rem of mathEval.requiredRemedials) {
      if ((mathEval.stageAnsweredCounts[rem.stage] ?? 0) <= 0) continue;
      pendingDrills.push({
        afterRefId: rem.afterRefId,
        fallbackBeforeRefId: rem.fallbackBeforeRefId,
        activity: { ...rem.activity },
      });
    }
  }

  const totalExtraCount = pendingDrills.length;
  const rawCoreBaseActivities = coalesceAdjacentSplitActivities(
    coreBaseWeeks.flatMap((w) =>
      w.activities.filter((a) => a.kind !== 'review').map((a) => ({ ...a })),
    ),
  );
  const coreActivities = injectAnchoredDrills(
    rawCoreBaseActivities,
    pendingDrills,
    quickReviewPhase1,
  );

  let packedCoreWeeks: AdaptiveWeekPlan[];
  const coreBaselineHasValidDurations = coreBaseWeeks.every((w) =>
    w.activities.every(
      (a) => typeof a.minutes === 'number' && Number.isFinite(a.minutes) && a.minutes > 0,
    ),
  );
  if (
    totalExtraCount === 0 &&
    !quickReviewPhase1 &&
    ceiling === MAX_WEEKLY_BUDGET_MINUTES &&
    coreBaselineHasValidDurations
  ) {
    packedCoreWeeks = coreBaseWeeks.map((w) => ({
      ...w,
      activities: w.activities.map((a) => ({ ...a })),
      adaptationNotesVi: diagnostic
        ? ['Lộ trình chuẩn 12 tuần khớp kết quả chẩn đoán, tối đa <= 420 phút/tuần.']
        : ['Lộ trình chuẩn 12 tuần mặc định (hãy làm bài chẩn đoán ở Phase 0 để cá nhân hóa).'],
    }));
  } else {
    packedCoreWeeks = packSegmentWeeks({
      activities: coreActivities,
      startWeek: 1,
      segment: 'core-12w',
      ceiling,
      baseWeeks: coreBaseWeeks,
      hasExtras: totalExtraCount > 0,
      defaultFocusPhase: 'phase-06',
    });
    if (quickReviewPhase1 && packedCoreWeeks[0]) {
      packedCoreWeeks[0].adaptationNotesVi.unshift(
        'Python đạt QUICK_REVIEW: rút gọn bài cơ bản Phase 1 (p01-01..08), bắt đầu từ p01-09 & giữ p01-09..16 + Mini-Project 1.',
      );
    }
  }

  const coreCount = packedCoreWeeks.length;
  let shiftedExtensions: AdaptiveWeekPlan[];
  const minExtReview = ceiling >= 120 ? 25 : 15;
  const optionalAiNodes = options.includeOptionalExtensions
    ? GRAPH_LESSONS.filter((l) => l.id === 'lesson-p08-09' || l.id === 'lesson-p08-10').map((l) => ({
        refId: l.id,
        kind: 'lesson',
        titleVi: l.titleVi,
        minutes: l.estMinutes,
      }))
    : [];
  const extBaselineHasValidDurations = extensionWeeks.every((w) =>
    w.activities.every(
      (a) => typeof a.minutes === 'number' && Number.isFinite(a.minutes) && a.minutes > 0,
    ),
  );
  const extensionFitsCeiling =
    optionalAiNodes.length === 0 &&
    ceiling === MAX_WEEKLY_BUDGET_MINUTES &&
    extBaselineHasValidDurations &&
    extensionWeeks.every((w) => w.totalMinutes <= ceiling && w.reviewMinutes >= minExtReview);

  if (extensionFitsCeiling) {
    shiftedExtensions = extensionWeeks.map((w, idx) => {
      const newWeekNumber = coreCount + idx + 1;
      return {
        ...w,
        week: newWeekNumber,
        maxAllowedMinutes: ceiling,
        activities: w.activities.map((a) => ({ ...a })),
        titleVi: w.titleVi.replace(/^Tuần \d+:/, `Tuần ${newWeekNumber}:`),
        adaptationNotesVi: ['Phần mở rộng sau Core Path (Phase 7-11).'],
      };
    });
  } else {
    const baseExtActivities = coalesceAdjacentSplitActivities(
      extensionWeeks.flatMap((w) =>
        w.activities.filter((a) => a.kind !== 'review').map((a) => ({ ...a })),
      ),
    );
    const extActivities: WeeklyActivity[] = [];
    let injectedOptional = false;
    for (const act of baseExtActivities) {
      if (!injectedOptional && act.refId === 'assess-p08-mastery' && optionalAiNodes.length > 0) {
        extActivities.push(...optionalAiNodes);
        injectedOptional = true;
      }
      extActivities.push(act);
    }
    if (!injectedOptional && optionalAiNodes.length > 0) {
      extActivities.push(...optionalAiNodes);
    }
    shiftedExtensions = packSegmentWeeks({
      activities: extActivities,
      startWeek: coreCount + 1,
      segment: 'extension-post-w12',
      ceiling,
      baseWeeks: extensionWeeks,
      hasExtras: false,
      defaultFocusPhase: 'phase-11',
    });
  }

  const allWeeks = renumberMultiPartActivitiesAcrossWeeks([...packedCoreWeeks, ...shiftedExtensions]);
  const aiSelection = selectNextRecommendedFromWeeks(allWeeks, completed);

  return {
    learningPath: 'AI_ENGINEER',
    weeklyCeilingMinutes: ceiling,
    coreWeeksCount: coreCount,
    totalWeeksCount: allWeeks.length,
    weeks: allWeeks,
    nextRecommendedRefId: aiSelection.nextRecommendedRefId,
    uncompletedTrackableCount: aiSelection.uncompletedTrackableCount,
    isScheduleCompleted: aiSelection.uncompletedTrackableCount === 0,
    terminationReason: aiSelection.terminationReason,
    blockedNextRefId: aiSelection.blockedNextRefId,
  };
}

function selectNextRecommendedFromWeeks(
  weeks: readonly AdaptiveWeekPlan[],
  completed: ReadonlySet<string>,
): {
  nextRecommendedRefId: string | null;
  uncompletedTrackableCount: number;
  terminationReason: ScheduleTerminationReason;
  blockedNextRefId: string | null;
} {
  let nextRecommendedRefId: string | null = null;
  let blockedNextRefId: string | null = null;
  const uncompletedTrackable = new Set<string>();

  for (const w of weeks) {
    for (const act of w.activities) {
      if (act.kind === 'review' || act.kind === 'practice-drill') continue;
      const baseRefId = stripActivityPartSuffix(act.refId);
      if (!completed.has(baseRefId)) {
        uncompletedTrackable.add(baseRefId);
        const isUnlocked = getMissingPrerequisites(baseRefId, completed).length === 0;
        if (isUnlocked && nextRecommendedRefId === null) {
          nextRecommendedRefId = baseRefId;
        } else if (!isUnlocked && blockedNextRefId === null) {
          blockedNextRefId = baseRefId;
        }
      }
    }
  }

  const uncompletedTrackableCount = uncompletedTrackable.size;
  const terminationReason: ScheduleTerminationReason =
    nextRecommendedRefId !== null
      ? 'ACTIONABLE'
      : uncompletedTrackableCount === 0
        ? 'ALL_COMPLETED'
        : 'BLOCKED_PREREQUISITES';

  return {
    nextRecommendedRefId,
    uncompletedTrackableCount,
    terminationReason,
    blockedNextRefId: nextRecommendedRefId === null ? blockedNextRefId : null,
  };
}

export interface ScheduledActivityNavigationInfo {
  rawRefId: string;
  baseRefId: string;
  href: string;
  isTrackableNode: boolean;
  isLocked: boolean;
  isCompleted: boolean;
  isSplitPart: boolean;
  partIndex: number | null;
  missingPrerequisites: ReturnType<typeof getMissingPrerequisites>;
}

export function getScheduledActivityNavigationInfo(
  activity: WeeklyActivity,
  completedRefIds: ReadonlySet<string> = new Set(),
): ScheduledActivityNavigationInfo {
  const baseRefId = stripActivityPartSuffix(activity.refId);
  const partMatch = /__part(\d+)$/.exec(activity.refId);
  const partIndex = partMatch ? Number(partMatch[1]) : null;
  const isTrackableNode = activity.kind !== 'review' && activity.kind !== 'practice-drill';
  const missingPrerequisites = isTrackableNode
    ? getMissingPrerequisites(baseRefId, completedRefIds)
    : [];
  const isLocked =
    isTrackableNode && baseRefId !== 'assess-diag-00' && missingPrerequisites.length > 0;
  const isCompleted = isTrackableNode && !isLocked && completedRefIds.has(baseRefId);
  const href = activity.kind === 'review' ? '/notes' : getCurriculumActivityHref(baseRefId);

  return {
    rawRefId: activity.refId,
    baseRefId,
    href,
    isTrackableNode,
    isLocked,
    isCompleted,
    isSplitPart: partMatch !== null,
    partIndex,
    missingPrerequisites,
  };
}

export function summarizeScheduledWeekProgress(
  week: Pick<AdaptiveWeekPlan, 'activities'>,
  completedRefIds: ReadonlySet<string> = new Set(),
): {
  trackableCount: number;
  completedCount: number;
  supplementaryDrillCount: number;
  allRequiredCompleted: boolean;
} {
  const seenTrackableBases = new Set<string>();
  const seenDrillBases = new Set<string>();
  let completedCount = 0;

  for (const act of week.activities) {
    if (act.kind === 'review') continue;
    const baseId = stripActivityPartSuffix(act.refId);
    if (act.kind === 'practice-drill') {
      seenDrillBases.add(baseId);
      continue;
    }
    if (seenTrackableBases.has(baseId)) continue;
    seenTrackableBases.add(baseId);
    const info = getScheduledActivityNavigationInfo(act, completedRefIds);
    if (info.isCompleted) {
      completedCount += 1;
    }
  }

  const trackableCount = seenTrackableBases.size;
  return {
    trackableCount,
    completedCount,
    supplementaryDrillCount: seenDrillBases.size,
    allRequiredCompleted: trackableCount > 0 && completedCount === trackableCount,
  };
}

export interface ScheduledLessonPartOccurrence {
  rawRefId: string;
  baseRefId: string;
  week: number;
  minutes: number;
  titleVi: string;
  partIndex: number | null;
  totalParts: number;
}

export interface ScheduledFollowUpDrill {
  refId: string;
  titleVi: string;
  minutes: number;
  href: string;
  week: number;
}

export interface LessonNextScheduleStep {
  kind: 'next-activity' | 'unlock-prerequisite' | 'return-to-roadmap' | 'schedule-complete';
  refId: string | null;
  href: string;
  titleVi: string;
  week: number | null;
  minutes: number | null;
  isSplitActivity: boolean;
  totalParts: number;
  isTargetLocked?: boolean;
  requiresCurrentLessonCompletion?: boolean;
}

export interface LessonScheduleNavigation {
  lessonId: string;
  learningPath: LearningPath;
  inActiveSchedule: boolean;
  isSkippedByQuickReview: boolean;
  isLocked: boolean;
  isCompleted: boolean;
  isCurrentRecommended: boolean;
  scheduledWeek: number | null;
  rawScheduledWeeks: number[];
  displayWeek: number | null;
  parts: ScheduledLessonPartOccurrence[];
  isSplitAcrossParts: boolean;
  totalScheduledMinutes: number;
  missingPrerequisites: ReturnType<typeof getMissingPrerequisites>;
  scheduledFollowUpDrills: ScheduledFollowUpDrill[];
  nextStep: LessonNextScheduleStep;
  fallbackRoadmapHref: string;
  recommendedHref: string;
}

function lookupCanonicalActivityMeta(baseId: string): {
  titleVi: string;
  estMinutes: number | null;
} {
  const node =
    GRAPH_LESSONS.find((l) => l.id === baseId) ??
    GRAPH_ASSESSMENTS.find((a) => a.id === baseId) ??
    GRAPH_PROJECTS.find((p) => p.id === baseId);
  return {
    titleVi: node?.titleVi ?? baseId,
    estMinutes: node?.estMinutes ?? null,
  };
}

/**
 * Active-schedule lesson navigation resolver replacing hardcoded `WEEKLY_PLAN.weeks` traversal:
 * - Follows the learner's active `AI_ENGINEER` or `DATA_ANALYST` schedule, post-diagnostic `QUICK_REVIEW`
 *   sequence, and DAG prerequisites (never jumps DA -> CV).
 * - Distinguishes split `__partN` schedule occurrences from the canonical navigable base `lessonId`
 *   and real completion proof (`completedRefIds.has(baseLessonId)`), handling `420 -> 60 -> 420` cleanly.
 * - Never exposes `"Tuần 1"` (`displayWeek: null`) or completion (`isCompleted: false`) on locked lessons.
 * - Provides a clean `"return-to-roadmap"` fallback for out-of-schedule lessons.
 */
export function resolveLessonScheduleNavigation(options: {
  lessonId: string;
  schedule: AdaptiveScheduleResult;
  completedRefIds?: ReadonlySet<string>;
  quickReviewCredit?: boolean;
}): LessonScheduleNavigation {
  const baseLessonId = stripActivityPartSuffix(options.lessonId);
  const completed = options.completedRefIds ?? new Set<string>();
  const learningPath = options.schedule.learningPath ?? 'AI_ENGINEER';
  const missingPrerequisites = getMissingPrerequisites(baseLessonId, completed);
  const isLocked = missingPrerequisites.length > 0;
  const isCompleted = !isLocked && completed.has(baseLessonId);
  const isCurrentRecommended =
    !isLocked && options.schedule.nextRecommendedRefId === baseLessonId;

  const flatNonReview: Array<{ week: number; activity: WeeklyActivity; baseId: string }> = [];
  const totalPartsByBase = new Map<string, number>();
  const totalMinutesByBase = new Map<string, number>();
  const firstWeekByBase = new Map<string, number>();
  const cleanTitleByBase = new Map<string, string>();

  for (const wk of options.schedule.weeks) {
    for (const act of wk.activities) {
      if (act.kind === 'review') continue;
      const baseId = stripActivityPartSuffix(act.refId);
      flatNonReview.push({ week: wk.week, activity: act, baseId });
      totalPartsByBase.set(baseId, (totalPartsByBase.get(baseId) ?? 0) + 1);
      totalMinutesByBase.set(baseId, (totalMinutesByBase.get(baseId) ?? 0) + act.minutes);
      if (!firstWeekByBase.has(baseId)) {
        firstWeekByBase.set(baseId, wk.week);
      }
      if (!cleanTitleByBase.has(baseId)) {
        const canonical = lookupCanonicalActivityMeta(baseId);
        const stripped = act.titleVi.replace(/\s*\(Phần \d+(?:\/\d+)?\)$/, '').trim();
        cleanTitleByBase.set(
          baseId,
          canonical.titleVi !== baseId ? canonical.titleVi : stripped || baseId,
        );
      }
    }
  }

  const totalCurrentParts = totalPartsByBase.get(baseLessonId) ?? 0;
  let seenPartIdx = 0;
  const parts: ScheduledLessonPartOccurrence[] = [];
  let lastOccurrenceFlatIndex = -1;

  flatNonReview.forEach((entry, flatIdx) => {
    if (entry.baseId !== baseLessonId) return;
    lastOccurrenceFlatIndex = flatIdx;
    seenPartIdx += 1;
    const match = /__part(\d+)$/.exec(entry.activity.refId);
    const partIndex = match
      ? Number(match[1])
      : totalCurrentParts > 1
        ? seenPartIdx
        : null;
    parts.push({
      rawRefId: entry.activity.refId,
      baseRefId: baseLessonId,
      week: entry.week,
      minutes: entry.activity.minutes,
      titleVi: entry.activity.titleVi,
      partIndex,
      totalParts: totalCurrentParts,
    });
  });

  const inActiveSchedule = parts.length > 0;
  const isSkippedByQuickReview =
    !inActiveSchedule &&
    Boolean(options.quickReviewCredit) &&
    PHASE1_QUICK_REVIEW_SKIP_IDS.has(baseLessonId);
  const rawScheduledWeeks = Array.from(new Set(parts.map((p) => p.week)));
  const scheduledWeek = inActiveSchedule ? (parts[0]?.week ?? null) : null;
  const displayWeek = !isLocked && inActiveSchedule ? scheduledWeek : null;
  const isSplitAcrossParts =
    parts.length > 1 || parts.some((p) => p.rawRefId.includes('__part'));
  const canonicalCurrent = lookupCanonicalActivityMeta(baseLessonId);
  const totalScheduledMinutes =
    parts.reduce((sum, p) => sum + p.minutes, 0) || (canonicalCurrent.estMinutes ?? 0);

  const scheduledFollowUpDrills: ScheduledFollowUpDrill[] = [];
  if (inActiveSchedule && lastOccurrenceFlatIndex >= 0) {
    const seenDrills = new Set<string>();
    for (let idx = lastOccurrenceFlatIndex + 1; idx < flatNonReview.length; idx += 1) {
      const entry = flatNonReview[idx];
      if (!entry) continue;
      if (entry.activity.kind !== 'practice-drill') break;
      if (seenDrills.has(entry.baseId)) continue;
      seenDrills.add(entry.baseId);
      scheduledFollowUpDrills.push({
        refId: entry.baseId,
        titleVi: cleanTitleByBase.get(entry.baseId) ?? entry.activity.titleVi,
        minutes: totalMinutesByBase.get(entry.baseId) ?? entry.activity.minutes,
        href: getCurriculumActivityHref(entry.baseId),
        week: firstWeekByBase.get(entry.baseId) ?? entry.week,
      });
    }
  }

  const buildStepForTarget = (
    kind: LessonNextScheduleStep['kind'],
    targetBaseId: string,
  ): LessonNextScheduleStep => {
    const canonical = lookupCanonicalActivityMeta(targetBaseId);
    const totalParts = totalPartsByBase.get(targetBaseId) ?? 1;
    const targetMissing = getMissingPrerequisites(targetBaseId, completed);
    const targetLocked = targetBaseId !== 'assess-diag-00' && targetMissing.length > 0;
    return {
      kind,
      refId: targetBaseId,
      href: getCurriculumActivityHref(targetBaseId),
      titleVi: cleanTitleByBase.get(targetBaseId) ?? canonical.titleVi,
      week: targetLocked ? null : (firstWeekByBase.get(targetBaseId) ?? null),
      minutes: totalMinutesByBase.get(targetBaseId) ?? canonical.estMinutes,
      isSplitActivity: totalParts > 1,
      totalParts,
      isTargetLocked: targetLocked,
      requiresCurrentLessonCompletion:
        !isCompleted && targetMissing.some((item) => item.id === baseLessonId),
    };
  };

  const recommendedRefId = options.schedule.nextRecommendedRefId;
  const recommendedHref = recommendedRefId
    ? getCurriculumActivityHref(recommendedRefId)
    : '/roadmap';

  let nextStep: LessonNextScheduleStep;
  if (!inActiveSchedule) {
    nextStep = recommendedRefId
      ? buildStepForTarget('return-to-roadmap', recommendedRefId)
      : {
          kind: 'return-to-roadmap',
          refId: null,
          href: '/roadmap',
          titleVi: 'Quay về lộ trình đang chọn',
          week: null,
          minutes: null,
          isSplitActivity: false,
          totalParts: 1,
        };
  } else if (isLocked) {
    const unlockTargetId =
      recommendedRefId ?? findActionablePrerequisiteId(baseLessonId, completed);
    nextStep = unlockTargetId
      ? buildStepForTarget('unlock-prerequisite', unlockTargetId)
      : {
          kind: 'unlock-prerequisite',
          refId: null,
          href: '/roadmap',
          titleVi: 'Hoàn thành điều kiện tiên quyết trên lộ trình',
          week: null,
          minutes: null,
          isSplitActivity: false,
          totalParts: 1,
          isTargetLocked: false,
          requiresCurrentLessonCompletion: false,
        };
  } else {
    let nextUncompletedId: string | null = null;
    let immediateNextCurriculumId: string | null = null;

    for (let idx = lastOccurrenceFlatIndex + 1; idx < flatNonReview.length; idx += 1) {
      const entry = flatNonReview[idx];
      if (!entry || entry.baseId === baseLessonId) continue;
      if (entry.activity.kind === 'practice-drill') continue;
      if (!immediateNextCurriculumId) {
        immediateNextCurriculumId = entry.baseId;
      }
      if (!completed.has(entry.baseId)) {
        nextUncompletedId = entry.baseId;
        break;
      }
    }

    const chosenNextId = nextUncompletedId ?? immediateNextCurriculumId;
    if (chosenNextId) {
      nextStep = buildStepForTarget('next-activity', chosenNextId);
    } else {
      nextStep = {
        kind: 'schedule-complete',
        refId: null,
        href: '/roadmap',
        titleVi: 'Đã hoàn tất các bước trong lộ trình đang chọn',
        week: null,
        minutes: null,
        isSplitActivity: false,
        totalParts: 1,
      };
    }
  }

  return {
    lessonId: baseLessonId,
    learningPath,
    inActiveSchedule,
    isSkippedByQuickReview,
    isLocked,
    isCompleted,
    isCurrentRecommended,
    scheduledWeek,
    rawScheduledWeeks,
    displayWeek,
    parts,
    isSplitAcrossParts,
    totalScheduledMinutes,
    missingPrerequisites,
    scheduledFollowUpDrills,
    nextStep,
    fallbackRoadmapHref: '/roadmap',
    recommendedHref,
  };
}
