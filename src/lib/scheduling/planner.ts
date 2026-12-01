import type { DiagnosticResult } from '@/types/domain';
import {
  GRAPH_ASSESSMENTS,
  GRAPH_LESSONS,
  GRAPH_PROJECTS,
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

const DOMAIN_TO_PHASES: Record<string, string[]> = {
  D2_PY_SYNTAX: ['phase-01'],
  D3_CODE_REPAIR: ['phase-01'],
  D4_GIT_CLI: ['phase-02'],
  D5_MATH_AI: ['phase-03'],
  D6_ML_HYGIENE: ['phase-04'],
  D7_TECH_ENGLISH: ['track-b'],
};

const EXTRA_REINFORCEMENT_ACTIVITIES: Record<string, WeeklyActivity[]> = {
  D2_PY_SYNTAX: [
    {
      refId: 'drill-p01-refs-memory',
      kind: 'practice-drill',
      titleVi: 'Luyện tập bổ sung: Tham chiếu Python, Aliasing & Trace tay',
      minutes: 45,
    },
    {
      refId: 'drill-p01-collections-debug',
      kind: 'practice-drill',
      titleVi: 'Luyện tập bổ sung: Slicing, Dict/Set & Debug không AI',
      minutes: 45,
    },
  ],
  D3_CODE_REPAIR: [
    {
      refId: 'drill-p01-traceback-lab',
      kind: 'practice-drill',
      titleVi: 'Luyện tập bổ sung: Giải mã 8 Traceback phổ biến bằng tay',
      minutes: 40,
    },
  ],
  D4_GIT_CLI: [
    {
      refId: 'drill-p02-git-venv',
      kind: 'practice-drill',
      titleVi: 'Luyện tập bổ sung: PowerShell, .venv & Git branch/merge an toàn',
      minutes: 40,
    },
  ],
  D5_MATH_AI: [
    {
      refId: 'drill-p03-vector-grad',
      kind: 'practice-drill',
      titleVi: 'Luyện tập bổ sung: Tích vô hướng, Ma trận & Gradient bằng số',
      minutes: 45,
    },
  ],
  D6_ML_HYGIENE: [
    {
      refId: 'drill-p04-leakage-audit',
      kind: 'practice-drill',
      titleVi: 'Luyện tập bổ sung: Phát hiện Data Leakage & Đánh giá lệch lớp',
      minutes: 40,
    },
  ],
  D7_TECH_ENGLISH: [
    {
      refId: 'drill-eng-glossary',
      kind: 'practice-drill',
      titleVi: 'Luyện tập bổ sung: Đọc 15 thông báo lỗi & Glossary Anh-Việt',
      minutes: 30,
    },
  ],
};

function inferActivityPhaseId(refId: string): string {
  const lesson = GRAPH_LESSONS.find((l) => l.id === refId);
  if (lesson) return lesson.phaseId;
  const assess = GRAPH_ASSESSMENTS.find((a) => a.id === refId);
  if (assess) return assess.phaseId;
  const proj = GRAPH_PROJECTS.find((p) => p.id === refId);
  if (proj) return proj.phaseId;
  if (refId.includes('eng')) return 'track-b';
  if (refId.includes('dsa')) return 'track-a';
  const match = refId.match(/p(\d{2})/);
  return match ? `phase-${match[1]}` : 'phase-01';
}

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
      ceiling >= 120 ? Math.max(minReview, Math.min(45, remainingBudget)) : Math.max(minReview, remainingBudget),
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
      localIdx < baseWeeks.length && baseRef
        ? baseRef.focusPhase
        : defaultFocusPhase;
    const baseTitleSuffix =
      localIdx < baseWeeks.length && baseRef
        ? baseRef.titleVi.replace(/^Tuần \d+:\s*/, '')
        : segment === 'core-12w'
          ? 'Hoàn thiện Core Path & Portfolio Project 1'
          : 'Mở rộng Nghiên cứu & Portfolio';

    const notes: string[] = [];
    if (weekActivities.some((a) => a.kind === 'practice-drill')) {
      notes.push('Đã chèn bài luyện tập tăng cường (EXTRA_PRACTICE) đúng giai đoạn tương ứng.');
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

  // Map EXTRA_PRACTICE drills strictly to their target phases
  const extrasByPhase = new Map<string, WeeklyActivity[]>();
  if (diagnostic) {
    for (const [domain, placement] of Object.entries(diagnostic.placements)) {
      if (placement === 'EXTRA_PRACTICE') {
        const targetPhase = (DOMAIN_TO_PHASES[domain] ?? ['phase-01'])[0] ?? 'phase-01';
        const drills = EXTRA_REINFORCEMENT_ACTIVITIES[domain] ?? [];
        const existing = extrasByPhase.get(targetPhase) ?? [];
        extrasByPhase.set(targetPhase, [...existing, ...drills.map((d) => ({ ...d }))]);
      }
    }
  }

  const totalExtraCount = Array.from(extrasByPhase.values()).reduce((sum, list) => sum + list.length, 0);

  // Build ordered Core stream with phase-aligned drill injection and optional QUICK_REVIEW Phase 1 skip
  const coreActivities: WeeklyActivity[] = [];
  for (const w of coreBaseWeeks) {
    for (const act of w.activities) {
      if (act.kind === 'review') continue;
      if (quickReviewPhase1 && PHASE1_QUICK_REVIEW_SKIP_IDS.has(act.refId)) {
        continue;
      }
      const actPhase = inferActivityPhaseId(act.refId);
      const pendingForPhase = extrasByPhase.get(actPhase);
      if (pendingForPhase && pendingForPhase.length > 0) {
        coreActivities.push(...pendingForPhase);
        extrasByPhase.delete(actPhase);
      }
      coreActivities.push({ ...act });
    }
  }
  for (const remaining of extrasByPhase.values()) {
    coreActivities.push(...remaining);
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
      if (act.kind !== 'review' && act.kind !== 'practice-drill' && !completed.has(baseRefId) &&
        getMissingPrerequisites(baseRefId, completed).length === 0) {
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
