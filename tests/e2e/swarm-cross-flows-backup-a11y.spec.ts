import fs from 'node:fs';
import path from 'node:path';
import { test, expect, chromium, type Page } from '@playwright/test';
import { seedPriorCurriculumProgress } from './curriculumFixture';
import {
  assertCleanLayoutAndHitTargets,
  prepareIsolatedProfileDir,
  resetIndexedDbViaUi,
} from './swarmTestHelpers';

const ORIGIN = process.env.BASE_URL ?? 'http://127.0.0.1:3000';
const WAVE6C_SCREENSHOT_DIR =
  process.env.AIFORGE_WAVE6C_SCREENSHOT_DIR ??
  path.join(process.cwd(), 'test-results', 'screenshots_wave6c');

const ALL_12_TABLES = [
  'userProfile',
  'curriculumVersion',
  'lessonProgress',
  'codingAttempts',
  'assessmentResults',
  'skillEvidence',
  'studySessions',
  'reviewSchedules',
  'completedProjects',
  'projectMilestones',
  'exerciseStates',
  'projectReveals',
] as const;

async function readTwelveTableCounts(page: Page): Promise<Record<string, number>> {
  return page.evaluate(
    (tableNames) =>
      new Promise<Record<string, number>>((resolve, reject) => {
        const req = indexedDB.open('AIForgeV2DB');
        req.onerror = () => reject(req.error);
        req.onsuccess = () => {
          const db = req.result;
          const tx = db.transaction([...tableNames], 'readonly');
          const counts: Record<string, number> = {};
          for (const name of tableNames) {
            const cReq = tx.objectStore(name).count();
            cReq.onsuccess = () => {
              counts[name] = cReq.result;
            };
          }
          tx.oncomplete = () => {
            db.close();
            resolve(counts);
          };
          tx.onerror = () => {
            db.close();
            reject(tx.error);
          };
        };
      }),
    ALL_12_TABLES,
  );
}

test.describe('Wave 6C — Cross-Flow Search Labs, Failed Gate Vietnamese Remedials, 12-Table Backup Roundtrip & Responsive/Zoom/Reduced-Motion A11y', () => {
  test('finds Labs in Global Search, renders Vietnamese remedial links on failed Mastery Gate without raw IDs, round-trips all 12 Dexie tables across wipe + F5, and passes 360x800 / 1366x768 / 200% zoom / reduced-motion checks', async (
    {},
    testInfo,
  ) => {
    test.setTimeout(180_000);
    fs.mkdirSync(WAVE6C_SCREENSHOT_DIR, { recursive: true });
    const profileDir = prepareIsolatedProfileDir('wave6c_cross_flows_a11y', true);
    const context = await chromium.launchPersistentContext(profileDir, {
      baseURL: ORIGIN,
      viewport: { width: 1366, height: 768 },
      reducedMotion: 'reduce',
    });

    try {
      const page = context.pages()[0] ?? (await context.newPage());
      const pageErrors: string[] = [];
      page.on('pageerror', (err) => pageErrors.push(err.message));

      await resetIndexedDbViaUi(page);

      // 1. Global Search finds Interactive AI Lab ("Gradient Descent") -> navigates directly to /labs/lab-04-gradient-descent
      await page.goto('/dashboard', { waitUntil: 'networkidle' });
      const searchInput = page.locator('#global-curriculum-search');
      await searchInput.focus();
      await searchInput.fill('Gradient Descent');
      const searchRegion = page.getByRole('region', { name: 'Kết quả tìm kiếm' });
      await expect(searchRegion).toBeVisible();
      const labLink = searchRegion.locator('a[href="/labs/lab-04-gradient-descent"]').first();
      await expect(labLink).toBeVisible();
      await labLink.click();
      await expect(page).toHaveURL(/\/labs\/lab-04-gradient-descent$/);
      await expect(page.locator('main h1')).toContainText(/Gradient Descent/i);

      // Verify Lab 04 oscillating state at lr = 1.00 renders accurately on UI
      const lrSlider = page
        .locator('label', { hasText: /Learning rate|Hệ số học|η/i })
        .locator('input[type="range"]')
        .first();
      if ((await lrSlider.count()) > 0) {
        await lrSlider.fill('1');
        await expect(page.locator('main')).not.toContainText(/Đang hội tụ về cực tiểu/i);
      }

      // 2. Failed Mastery Gate shows Vietnamese lesson titles as clickable links (0 raw `lesson-p01-*` IDs in link text!)
      await seedPriorCurriculumProgress(page, 'assess-p01-mastery');
      await page.goto('/assessments/assess-p01-mastery', { waitUntil: 'networkidle' });
      await page.getByRole('button', { name: /Nộp bài kiểm tra/i }).click();
      const outcomeSection = page.getByRole('region', { name: 'Kết quả bài kiểm tra' });
      await expect(outcomeSection).toContainText(/CHƯA ĐẠT/i);
      const remedialLinks = outcomeSection.locator('a[href^="/learn/lesson-"]');
      const remCount = await remedialLinks.count();
      expect(remCount).toBeGreaterThanOrEqual(1);
      for (let i = 0; i < remCount; i++) {
        const text = (await remedialLinks.nth(i).innerText()).trim();
        expect(text).toMatch(/^Ôn bài:/);
        expect(text).not.toMatch(/\blesson-[a-z0-9-]+/i);
      }

      // 3. Populate non-empty records across all 12 Dexie tables -> Export JSON -> Wipe all -> Import + Force Override check -> F5 -> 12/12 tables match!
      await page.evaluate(
        () =>
          new Promise<void>((resolve, reject) => {
            const req = indexedDB.open('AIForgeV2DB');
            req.onerror = () => reject(req.error);
            req.onsuccess = () => {
              const db = req.result;
              const now = '2026-12-18T10:00:00.000Z';
              const tx = db.transaction(
                [
                  'studySessions',
                  'reviewSchedules',
                  'exerciseStates',
                  'projectReveals',
                ],
                'readwrite',
              );
              tx.objectStore('studySessions').put({
                id: 'sess-wave6c-1',
                weekNumber: 1,
                activityRefId: 'lesson-p01-01',
                minutesSpent: 35,
                completedAt: now,
              });
              tx.objectStore('reviewSchedules').put({
                id: 'rev-wave6c-1',
                itemId: 'lesson-p01-01',
                itemType: 'LESSON',
                titleVi: 'Biến & Tham chiếu Python',
                intervalDays: 6,
                easeFactor: 2.5,
                repetitions: 2,
                lapses: 0,
                dueAt: '2026-12-24T17:00:00.000Z',
                lastReviewedAt: now,
              });
              tx.objectStore('exerciseStates').put({
                exerciseId: 'ex-p01-01-debug-alias',
                lessonId: 'lesson-p01-01',
                maxHintLevelRevealed: 2,
                usedSolutionReveal: false,
                wrongChoiceAttempts: 0,
                draftCode: '# wave6c_12table_draft\ndef fix_alias(x): return list(x)\n',
                updatedAt: now,
              });
              tx.objectStore('projectReveals').put({
                projectId: 'mini-p01-cli-tracker',
                unlocked: true,
                unlockedAt: now,
              });
              tx.oncomplete = () => {
                db.close();
                resolve();
              };
              tx.onerror = () => {
                db.close();
                reject(tx.error);
              };
            };
          }),
      );

      await page.goto('/settings', { waitUntil: 'networkidle' });
      const countsBeforeExport = await readTwelveTableCounts(page);
      for (const table of ALL_12_TABLES) {
        expect(
          countsBeforeExport[table],
          `Table ${table} should have >= 1 row before export`,
        ).toBeGreaterThanOrEqual(1);
      }

      const [download] = await Promise.all([
        page.waitForEvent('download'),
        page.getByRole('button', { name: /Xuất bản sao lưu JSON/i }).click(),
      ]);
      const backupFile = testInfo.outputPath('wave6c-12tables-backup.json');
      await download.saveAs(backupFile);

      // Wipe all progress completely
      await resetIndexedDbViaUi(page);
      const countsAfterReset = await readTwelveTableCounts(page);
      expect(countsAfterReset.codingAttempts).toBe(0);
      expect(countsAfterReset.exerciseStates).toBe(0);
      expect(countsAfterReset.projectReveals).toBe(0);

      // Create newer local activity so we ALSO verify the Force-Override confirmation dialog ("Xác nhận ghi đè bằng bản sao lưu này")!
      await page.locator('#profile-name').fill('Tiến độ Mới Tạm Thời');
      await page.getByRole('button', { name: /Lưu cài đặt/i }).click();
      await page.goto('/learn/lesson-p00-01', { waitUntil: 'networkidle' });
      await page.getByRole('button', { name: /Đánh dấu đã đọc/i }).click();

      await page.goto('/settings', { waitUntil: 'networkidle' });
      await page.locator('input[type="file"]').setInputFiles(backupFile);
      const overrideDialog = page.locator('dialog[open]', {
        hasText: /Tiến độ trên máy mới hơn tệp sao lưu/i,
      });
      await expect(overrideDialog).toBeVisible();
      await overrideDialog
        .getByRole('button', { name: /Xác nhận ghi đè bằng bản sao lưu này/i })
        .click();
      await expect(page.getByRole('status')).toContainText(/Đã xác nhận ghi đè và khôi phục/i);

      await page.reload({ waitUntil: 'networkidle' });
      const countsAfterRestore = await readTwelveTableCounts(page);
      expect(countsAfterRestore).toEqual(countsBeforeExport);

      // Verify draftCode in exerciseStates also hydrated back into the editor UI
      await page.goto('/practice/ex-p01-01-debug-alias', { waitUntil: 'networkidle' });
      await expect(
        page.getByRole('textbox', { name: 'Trình soạn thảo mã Python' }),
      ).toHaveValue(/wave6c_12table_draft/);

      // 4. Responsive & A11y audit: 1366x768, 360x800 (no horizontal overflow), 200% zoom simulation (683x384 CSS px), and prefers-reduced-motion
      const reducedMotionMatches = await page.evaluate(
        () => window.matchMedia('(prefers-reduced-motion: reduce)').matches,
      );
      expect(reducedMotionMatches).toBe(true);

      await page.setViewportSize({ width: 1366, height: 768 });
      await page.goto('/dashboard', { waitUntil: 'networkidle' });
      await assertCleanLayoutAndHitTargets(page, '/dashboard@1366x768');
      await page.screenshot({
        path: path.join(WAVE6C_SCREENSHOT_DIR, 'wave6c_dashboard_1366x768.png'),
      });

      await page.setViewportSize({ width: 360, height: 800 });
      for (const route of ['/dashboard', '/learn/lesson-p00-01', '/labs/lab-04-gradient-descent', '/settings']) {
        await page.goto(route, { waitUntil: 'networkidle' });
        await assertCleanLayoutAndHitTargets(page, `${route}@360x800`);
      }
      await page.screenshot({
        path: path.join(WAVE6C_SCREENSHOT_DIR, 'wave6c_settings_360x800.png'),
      });

      // 200% browser zoom equivalent on a 1366x768 laptop screen === 683x384 CSS viewport
      await page.setViewportSize({ width: 683, height: 384 });
      await page.goto('/labs/lab-14-rag-chunking', { waitUntil: 'networkidle' });
      const zoomOverflowPx = await page.evaluate(() =>
        Math.max(0, document.documentElement.scrollWidth - window.innerWidth),
      );
      expect(zoomOverflowPx).toBe(0);
      await page.screenshot({
        path: path.join(WAVE6C_SCREENSHOT_DIR, 'wave6c_lab14_zoom200_683x384.png'),
      });

      expect(pageErrors).toEqual([]);
    } finally {
      await context.close();
      fs.rmSync(profileDir, { recursive: true, force: true });
    }
  });
});
