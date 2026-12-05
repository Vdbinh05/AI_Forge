import type { DiagnosticResult } from '@/types/domain';
import {
  WEEKLY_PLAN,
  type WeeklyActivity,
  type WeekPlanEntry,
} from '@/lib/content/curriculum';
import {
  getMissingPrerequisites,
  hasPythonQuickReview,
  PHASE1_QUICK_REVIEW_SKIP_IDS,
} from '@/lib/curriculum/prerequisites';

export const MIN_WEEKLY_BUDGET_MINUTES = 60;
export const MAX_WEEKLY_BUDGET_MINUTES = 420;

export interface AdaptiveWeekPlan extends WeekPlanEntry {
  adaptationNotesVi: string[];
}

export interface AdaptiveScheduleResult {
  weeklyCeilingMinutes: number;
  coreWeeksCount: number;
  totalWeeksCount: number;
  weeks: AdaptiveWeekPlan[];
  nextRecommendedRefId: string | null;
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

function splitOversizedActivities(
  items: WeeklyActivity[],
  maxChunkMinutes: number,
): WeeklyActivity[] {
  const safeCap = Math.max(30, maxChunkMinutes);
  const result: WeeklyActivity[] = [];

  for (const item of items) {
    if (item.minutes <= safeCap) {
      result.push({ ...item });
      continue;
    }
    const parts = Math.ceil(item.minutes / safeCap);
    let remaining = item.minutes;
    for (let idx = 1; idx <= parts; idx++) {
      const partMins = idx === parts ? remaining : Math.min(safeCap, remaining);
      remaining -= partMins;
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
}): AdaptiveWeekPlan[] {
  const { activities, startWeek, segment, ceiling, baseWeeks, hasExtras, defaultFocusPhase } =
    options;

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
        : segment === 'core-12w'
          ? 'Hoàn thiện Core Path & Portfolio Project 1'
          : 'Mở rộng Nghiên cứu & Portfolio';

    const notes: string[] = [];
    if (weekActivities.some((a) => a.kind === 'practice-drill')) {
      notes.push(
        'Đã xếp bài luyện tập tăng cường (EXTRA_PRACTICE) ngay sau các bài học nền tảng tương ứng.',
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
 * Generates a personalized weekly roadmap strictly preserving <= weeklyBudgetMinutes (60..420m/wk)
 * and structured spaced review across ALL weeks (Core + Extension; >= 25m/wk for budgets >= 120m).
 * USR-B-03: Remedial EXTRA_PRACTICE drills are ALWAYS scheduled AFTER their prerequisite foundational
 * lessons, never dumped at the top of Week 1 before lesson-p01-01.
 */
export function buildAdaptiveSchedule(options: {
  diagnostic: DiagnosticResult | null;
  weeklyBudgetMinutes?: number;
  completedRefIds?: ReadonlySet<string>;
  quickReviewCredit?: boolean;
}): AdaptiveScheduleResult {
  const ceiling = Math.min(
    MAX_WEEKLY_BUDGET_MINUTES,
    Math.max(MIN_WEEKLY_BUDGET_MINUTES, options.weeklyBudgetMinutes ?? MAX_WEEKLY_BUDGET_MINUTES),
  );
  const completed = options.completedRefIds ?? new Set<string>();
  const diagnostic = options.diagnostic;
  const quickReviewPhase1 = options.quickReviewCredit ?? hasPythonQuickReview(diagnostic);

  const coreBaseWeeks = WEEKLY_PLAN.weeks.filter((w) => w.segment === 'core-12w');
  const extensionWeeks = WEEKLY_PLAN.weeks.filter((w) => w.segment !== 'core-12w');

  // Collect anchored EXTRA_PRACTICE drills so each is placed AFTER its foundational lesson
  const pendingDrills: AnchoredReinforcementDrill[] = [];
  if (diagnostic) {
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

  const totalExtraCount = pendingDrills.length;
  const insertedDrillIds = new Set<string>();

  const coreActivities: WeeklyActivity[] = [];
  for (const w of coreBaseWeeks) {
    for (const act of w.activities) {
      if (act.kind === 'review') continue;
      if (quickReviewPhase1 && PHASE1_QUICK_REVIEW_SKIP_IDS.has(act.refId)) {
        continue;
      }

      // If an anchor lesson was skipped (e.g., quick review), inject before the fallback gate
      for (const drill of pendingDrills) {
        if (
          !insertedDrillIds.has(drill.activity.refId) &&
          drill.fallbackBeforeRefId === act.refId
        ) {
          coreActivities.push({ ...drill.activity });
          insertedDrillIds.add(drill.activity.refId);
        }
      }

      coreActivities.push({ ...act });

      // Normal path: inject remedial drill immediately AFTER its foundational lesson
      for (const drill of pendingDrills) {
        if (!insertedDrillIds.has(drill.activity.refId) && drill.afterRefId === act.refId) {
          coreActivities.push({ ...drill.activity });
          insertedDrillIds.add(drill.activity.refId);
        }
      }
    }
  }

  for (const drill of pendingDrills) {
    if (!insertedDrillIds.has(drill.activity.refId)) {
      coreActivities.push({ ...drill.activity });
      insertedDrillIds.add(drill.activity.refId);
    }
  }

  let packedCoreWeeks: AdaptiveWeekPlan[];
  if (totalExtraCount === 0 && !quickReviewPhase1 && ceiling === MAX_WEEKLY_BUDGET_MINUTES) {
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
  const extensionFitsCeiling =
    ceiling === MAX_WEEKLY_BUDGET_MINUTES &&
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
    const extActivities = extensionWeeks.flatMap((w) =>
      w.activities.filter((a) => a.kind !== 'review').map((a) => ({ ...a })),
    );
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

  const allWeeks = [...packedCoreWeeks, ...shiftedExtensions];
  let nextRecommendedRefId: string | null = null;
  for (const w of allWeeks) {
    for (const act of w.activities) {
      const baseRefId = act.refId.split('__part')[0] ?? act.refId;
      // Reinforcement drills are scheduled practice, with no completion record of their own.
      if (
        act.kind !== 'review' &&
        act.kind !== 'practice-drill' &&
        !completed.has(baseRefId) &&
        getMissingPrerequisites(baseRefId, completed).length === 0
      ) {
        nextRecommendedRefId = baseRefId;
        break;
      }
    }
    if (nextRecommendedRefId) break;
  }

  return {
    weeklyCeilingMinutes: ceiling,
    coreWeeksCount: coreCount,
    totalWeeksCount: allWeeks.length,
    weeks: allWeeks,
    nextRecommendedRefId,
  };
}
