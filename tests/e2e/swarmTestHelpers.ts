import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { expect, type Page } from '@playwright/test';
import { priorCurriculumEvidence } from '../fixtures/curriculum';
import evidenceIndex from '../../content/curriculum/EVIDENCE_INDEX.json';
import assessments from '../../content/assessments/ASSESSMENTS.json';
import type {
  AssessmentResult,
  CodingAttempt,
  LessonProgress,
  LearningPath,
  ReviewSchedule,
  UserProfile,
} from '../../src/types/domain';

export const STAGING_TEST_PROFILES_ROOT =
  process.env.AIFORGE_E2E_PROFILES_ROOT ??
  path.join(os.tmpdir(), 'ai-forge-e2e-profiles');

export const ARTIFACT_SCREENSHOT_DIR =
  process.env.AIFORGE_E2E_SCREENSHOT_DIR ??
  path.join(process.cwd(), 'test-results', 'screenshots');

export function prepareIsolatedProfileDir(profileName: string, clean = true): string {
  const safeName = profileName.replace(/[^a-zA-Z0-9_-]/g, '_');
  const dir = path.join(STAGING_TEST_PROFILES_ROOT, safeName);
  if (clean && fs.existsSync(dir)) {
    fs.rmSync(dir, { recursive: true, force: true });
  }
  fs.mkdirSync(dir, { recursive: true });
  fs.mkdirSync(ARTIFACT_SCREENSHOT_DIR, { recursive: true });
  return dir;
}

export async function resetIndexedDbViaUi(page: Page): Promise<void> {
  await page.goto('/settings', { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: /Xóa toàn bộ tiến độ/i }).click();
  await page.getByRole('button', { name: /Đồng ý xóa toàn bộ/i }).click();
  await expect(page.getByRole('status')).toContainText(/đặt lại toàn bộ/i);
}

/**
 * Seeds complete shared Phase 0–2 + Track B (eng-01..04, eng-08) + Track A (dsa-01..02)
 * foundations so the learner stands at the exact AI Engineer (`lesson-p03-01`) vs
 * Data Analyst (`lesson-da-01`) divergence point.
 */
export async function seedSharedAiDaFoundations(page: Page): Promise<void> {
  const baseForDa01 = priorCurriculumEvidence('lesson-da-01');
  const extraLessonIds = [
    'lesson-p00-01',
    'lesson-eng-01',
    'lesson-eng-02',
    'lesson-eng-03',
    'lesson-eng-04',
    'lesson-eng-08',
    'lesson-dsa-01',
    'lesson-dsa-02',
    'lesson-p01-01',
    'lesson-p01-02',
    'lesson-p01-03',
    'lesson-p01-04',
    'lesson-p01-05',
    'lesson-p01-06',
    'lesson-p01-07',
    'lesson-p01-08',
    'lesson-p01-09',
    'lesson-p01-10',
    'lesson-p01-11',
    'lesson-p01-12',
    'lesson-p01-13',
    'lesson-p01-14',
    'lesson-p01-15',
    'lesson-p01-16',
    'lesson-p02-01',
    'lesson-p02-02',
    'lesson-p02-03',
    'lesson-p02-04',
    'lesson-p02-05',
    'lesson-p02-06',
    'lesson-p02-07',
    'lesson-p02-08',
    'lesson-p02-09',
    'lesson-p02-10',
  ];

  const existingLessons = new Set(baseForDa01.lessonProgress.map((l) => l.lessonId));
  const lessonProgress: LessonProgress[] = [...baseForDa01.lessonProgress];
  const codingAttempts: CodingAttempt[] = [...baseForDa01.codingAttempts];
  const rawExercises = evidenceIndex.exercises as unknown as Record<
    string,
    [string, string[], string, string, string, string?]
  >;

  for (const lessonId of extraLessonIds) {
    if (existingLessons.has(lessonId)) continue;
    existingLessons.add(lessonId);
    const coreExIds = Object.entries(rawExercises)
      .filter(([, meta]) => meta[0] === lessonId && !meta[5])
      .map(([exId]) => exId);
    for (const exId of coreExIds) {
      codingAttempts.push({
        id: `fixture-shared-${exId}`,
        exerciseId: exId,
        lessonId,
        code: '# shared foundation fixture independent pass',
        passed: true,
        passedTests: 3,
        totalTests: 3,
        stdout: '',
        stderr: '',
        maxHintLevelUsed: 0,
        usedSolutionReveal: false,
        durationMs: 5,
        createdAt: baseForDa01.timestamp,
      });
    }
    lessonProgress.push({
      lessonId,
      masteryState: 'MASTERED',
      viewedAt: baseForDa01.timestamp,
      completedReading: true,
      bookmarked: false,
      noteMarkdown: '',
      passedExerciseIds: [...coreExIds],
      independentSolveExerciseIds: [...coreExIds],
      lastScore: 1,
      updatedAt: baseForDa01.timestamp,
    });
  }

  const diagSpec = assessments.assessments.find((a) => a.id === 'assess-diag-00');
  const assessmentResults: AssessmentResult[] = [...baseForDa01.assessmentResults];
  if (diagSpec && !assessmentResults.some((r) => r.assessmentId === 'assess-diag-00')) {
    assessmentResults.push({
      id: 'fixture-assess-diag-00',
      assessmentId: 'assess-diag-00',
      score: 0.72,
      passed: true,
      examMode: true,
      domainBreakdown: {
        D1_CPP_LOGIC: 0.85,
        D2_PY_SYNTAX: 0.65,
        D3_CODE_REPAIR: 0.65,
        D4_DATA_TOOLS: 0.7,
        D5_MATH_AI: 0.7,
        D6_ML_HYGIENE: 0.7,
        D7_TECH_ENGLISH: 0.75,
      },
      answers: {},
      completedAt: baseForDa01.timestamp,
    });
  }

  const completedProjectIds = Array.from(
    new Set([...baseForDa01.completedProjectIds, 'mini-p01-cli-tracker', 'mini-p02-data-cleaner']),
  );
  const projectMilestones = [...baseForDa01.projectMilestones];
  const milestoneMap = evidenceIndex.projectMilestones as Record<string, string[]>;
  for (const projId of completedProjectIds) {
    for (const msId of milestoneMap[projId] ?? []) {
      const key = `${projId}::${msId}`;
      if (!projectMilestones.some((m) => m.id === key)) {
        projectMilestones.push({
          id: key,
          projectId: projId,
          milestoneId: msId,
          completed: true,
          completedAt: baseForDa01.timestamp,
        });
      }
    }
  }

  await page.evaluate(
    (payload) =>
      new Promise<void>((resolve, reject) => {
        const opening = indexedDB.open('AIForgeV2DB');
        opening.onerror = () => reject(opening.error);
        opening.onsuccess = () => {
          const database = opening.result;
          const tx = database.transaction(
            [
              'lessonProgress',
              'codingAttempts',
              'assessmentResults',
              'completedProjects',
              'projectMilestones',
            ],
            'readwrite',
          );
          tx.oncomplete = () => {
            database.close();
            resolve();
          };
          tx.onabort = () => {
            database.close();
            reject(tx.error);
          };
          for (const lp of payload.lessonProgress) {
            tx.objectStore('lessonProgress').put(lp);
          }
          for (const att of payload.codingAttempts) {
            tx.objectStore('codingAttempts').put(att);
          }
          for (const ar of payload.assessmentResults) {
            tx.objectStore('assessmentResults').put(ar);
          }
          for (const ms of payload.projectMilestones) {
            tx.objectStore('projectMilestones').put(ms);
          }
          for (const id of payload.completedProjectIds) {
            tx.objectStore('completedProjects').put({
              id,
              completedAt: payload.timestamp,
              notesVi: `Hoàn thành dự án nền tảng ${id}`,
            });
          }
        };
      }),
    {
      lessonProgress,
      codingAttempts,
      assessmentResults,
      projectMilestones,
      completedProjectIds,
      timestamp: baseForDa01.timestamp,
    },
  );
}

export async function readRawUserProfile(
  page: Page,
): Promise<(Record<string, unknown> & Partial<UserProfile>) | null> {
  return page.evaluate(
    () =>
      new Promise((resolve, reject) => {
        const opening = indexedDB.open('AIForgeV2DB');
        opening.onerror = () => reject(opening.error);
        opening.onsuccess = () => {
          const database = opening.result;
          const tx = database.transaction('userProfile', 'readonly');
          const req = tx.objectStore('userProfile').get('learner-primary');
          req.onsuccess = () => {
            const val = req.result ?? null;
            database.close();
            resolve(val);
          };
          req.onerror = () => {
            database.close();
            reject(req.error);
          };
        };
      }),
  );
}

/**
 * Writes a legacy UserProfile record that ONLY sets `activeCareerTargetId: 'career-da-intern'`
 * with NO `learningPath` property at all (verifying legacy backward-compatibility).
 */
export async function seedLegacyCareerOnlyDaProfile(page: Page): Promise<void> {
  await page.evaluate(
    () =>
      new Promise<void>((resolve, reject) => {
        const opening = indexedDB.open('AIForgeV2DB');
        opening.onerror = () => reject(opening.error);
        opening.onsuccess = () => {
          const database = opening.result;
          const tx = database.transaction('userProfile', 'readwrite');
          const store = tx.objectStore('userProfile');
          const req = store.get('learner-primary');
          req.onsuccess = () => {
            const base = (req.result as Record<string, unknown> | undefined) ?? {
              id: 'learner-primary',
              displayName: 'Sinh viên Legacy DA',
              weeklyBudgetMinutes: 420,
              themePreference: 'system',
              onboardingCompleted: true,
              diagnosticResult: null,
            };
            const clone: Record<string, unknown> = {
              ...base,
              activeCareerTargetId: 'career-da-intern',
              updatedAt: '2026-12-10T08:00:00.000Z',
            };
            delete clone.learningPath;
            store.put(clone);
          };
          tx.oncomplete = () => {
            database.close();
            resolve();
          };
          tx.onabort = () => {
            database.close();
            reject(tx.error);
          };
        };
      }),
  );
}

export async function seedSm2BacklogFixture(
  page: Page,
  overdueCount: number,
  futureCount: number,
): Promise<{ futureIdsAndDueAt: Record<string, string> }> {
  const now = Date.now();
  const DAY_MS = 24 * 60 * 60 * 1000;
  const schedules: ReviewSchedule[] = [];
  const futureIdsAndDueAt: Record<string, string> = {};

  for (let i = 0; i < overdueCount; i++) {
    const daysOverdue = overdueCount - i;
    const dueAt = new Date(now - daysOverdue * DAY_MS).toISOString();
    const lastReviewedAt = new Date(now - (daysOverdue + 3) * DAY_MS).toISOString();
    schedules.push({
      id: `sm2-overdue-${String(i + 1).padStart(2, '0')}`,
      itemId: `term-overdue-${i + 1}`,
      itemType: 'GLOSSARY',
      titleVi: `Thẻ ôn tập quá hạn #${i + 1}`,
      intervalDays: 3,
      easeFactor: 2.5,
      repetitions: 1,
      lapses: i % 3 === 0 ? 2 : 0,
      dueAt,
      lastReviewedAt,
    });
  }

  for (let j = 0; j < futureCount; j++) {
    const dueAt = new Date(now + (10 + j) * DAY_MS).toISOString();
    const id = `sm2-future-${String(j + 1).padStart(2, '0')}`;
    futureIdsAndDueAt[id] = dueAt;
    schedules.push({
      id,
      itemId: `term-future-${j + 1}`,
      itemType: 'GLOSSARY',
      titleVi: `Thẻ chưa đến hạn #${j + 1}`,
      intervalDays: 10,
      easeFactor: 2.5,
      repetitions: 0,
      lapses: 0,
      dueAt,
      lastReviewedAt: null,
    });
  }

  await page.evaluate(
    (items) =>
      new Promise<void>((resolve, reject) => {
        const opening = indexedDB.open('AIForgeV2DB');
        opening.onerror = () => reject(opening.error);
        opening.onsuccess = () => {
          const database = opening.result;
          const tx = database.transaction('reviewSchedules', 'readwrite');
          const store = tx.objectStore('reviewSchedules');
          store.clear();
          for (const item of items) {
            store.put(item);
          }
          tx.oncomplete = () => {
            database.close();
            resolve();
          };
          tx.onabort = () => {
            database.close();
            reject(tx.error);
          };
        };
      }),
    schedules,
  );

  return { futureIdsAndDueAt };
}

export async function readAllReviewSchedules(page: Page): Promise<ReviewSchedule[]> {
  return page.evaluate(
    () =>
      new Promise((resolve, reject) => {
        const opening = indexedDB.open('AIForgeV2DB');
        opening.onerror = () => reject(opening.error);
        opening.onsuccess = () => {
          const database = opening.result;
          const tx = database.transaction('reviewSchedules', 'readonly');
          const req = tx.objectStore('reviewSchedules').getAll();
          req.onsuccess = () => {
            const list = (req.result as ReviewSchedule[]) ?? [];
            database.close();
            resolve(list);
          };
          req.onerror = () => {
            database.close();
            reject(req.error);
          };
        };
      }),
  );
}

/**
 * Selects AI_ENGINEER or DATA_ANALYST on /settings or /roadmap using semantic controls
 * (<select>, radio input, or button) and saves if on /settings form.
 */
export async function switchLearningPathInUi(
  page: Page,
  targetPath: LearningPath,
  options?: { submitSettingsForm?: boolean },
): Promise<void> {
  const vnPattern =
    targetPath === 'DATA_ANALYST'
      ? /Phân tích Dữ liệu|Data Analyst/i
      : /Kỹ sư AI|AI Engineer/i;

  // 1. Check for <select> containing option value="DATA_ANALYST" or "AI_ENGINEER"
  const pathSelect = page
    .locator('select')
    .filter({ has: page.locator(`option[value="${targetPath}"]`) })
    .first();
  if ((await pathSelect.count()) > 0 && (await pathSelect.isVisible())) {
    await pathSelect.selectOption(targetPath);
  } else {
    // 2. Check for radio input with value=targetPath or matching label
    const radioByValue = page.locator(`input[type="radio"][value="${targetPath}"]`).first();
    if ((await radioByValue.count()) > 0) {
      await radioByValue.check({ force: true });
    } else {
      const radioByLabel = page.getByRole('radio', { name: vnPattern }).first();
      if ((await radioByLabel.count()) > 0 && (await radioByLabel.isVisible())) {
        await radioByLabel.check();
      } else {
        // 3. Fallback to button/tab switching path
        const pathBtn = page.getByRole('button', { name: vnPattern }).first();
        await expect(pathBtn).toBeVisible();
        await pathBtn.click();
      }
    }
  }

  if (options?.submitSettingsForm) {
    const saveBtn = page.getByRole('button', { name: /Lưu cài đặt/i });
    if ((await saveBtn.count()) > 0 && (await saveBtn.isVisible())) {
      await saveBtn.click();
      await expect(page.getByRole('status')).toContainText(/Đã lưu|Đã chuyển lộ trình/i);
    }
  }
}

/**
 * Verifies zero horizontal overflow (without html/body overflow-x:hidden masking)
 * and confirms visible primary CTA buttons/links are uncovered at their visual center.
 */
export async function assertCleanLayoutAndHitTargets(
  page: Page,
  routeLabel: string,
): Promise<void> {
  const audit = await page.evaluate(() => {
    const docEl = document.documentElement;
    const body = document.body;
    const overflowPx = Math.max(0, docEl.scrollWidth - window.innerWidth);
    const htmlOverflowX = getComputedStyle(docEl).overflowX;
    const bodyOverflowX = getComputedStyle(body).overflowX;

    const candidates = Array.from(
      document.querySelectorAll<HTMLElement>('main .btn-primary, main button.btn-secondary'),
    ).filter((el) => {
      const style = getComputedStyle(el);
      if (style.display === 'none' || style.visibility === 'hidden') return false;
      const r = el.getBoundingClientRect();
      return (
        r.width >= 16 &&
        r.height >= 16 &&
        r.top >= 64 &&
        r.bottom <= window.innerHeight - 4 &&
        r.left >= 0 &&
        r.right <= window.innerWidth
      );
    });

    const coveredButtons: string[] = [];
    for (const btn of candidates.slice(0, 5)) {
      const r = btn.getBoundingClientRect();
      const cx = r.left + r.width / 2;
      const cy = r.top + r.height / 2;
      const topEl = document.elementFromPoint(cx, cy);
      if (topEl && !btn.contains(topEl) && !topEl.contains(btn)) {
        coveredButtons.push(
          `${(btn.textContent ?? '').trim().slice(0, 40)} covered by <${topEl.tagName.toLowerCase()} class="${topEl.className}">`,
        );
      }
    }

    return {
      overflowPx,
      htmlOverflowX,
      bodyOverflowX,
      coveredButtons,
    };
  });

  expect(audit.overflowPx, `Horizontal overflow on ${routeLabel}`).toBe(0);
  expect(audit.htmlOverflowX, `html overflow-x must not hide overflow on ${routeLabel}`).not.toBe(
    'hidden',
  );
  expect(audit.bodyOverflowX, `body overflow-x must not hide overflow on ${routeLabel}`).not.toBe(
    'hidden',
  );
  expect(audit.coveredButtons, `Covered CTA buttons on ${routeLabel}`).toEqual([]);
}
