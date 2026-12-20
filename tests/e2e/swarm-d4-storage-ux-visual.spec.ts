import { spawnSync } from 'node:child_process';
import fs, { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { test, expect, chromium } from '@playwright/test';
import {
  ARTIFACT_SCREENSHOT_DIR,
  assertCleanLayoutAndHitTargets,
  prepareIsolatedProfileDir,
  resetIndexedDbViaUi,
} from './swarmTestHelpers';

const ORIGIN = process.env.BASE_URL ?? 'http://127.0.0.1:3000';

const EX_P02_06_PANDAS_REF = `import pandas as pd

def summarize_val_scores(df: pd.DataFrame, min_score: float = 0.0) -> dict[str, float]:
    mask = (df['split'] == 'val') & df['score'].notna() & (df['score'] >= min_score)
    filtered = df.loc[mask]
    if filtered.empty:
        return {}
    means = filtered.groupby('model')['score'].mean().round(4)
    return {str(k): float(v) for k, v in means.items()}
`;

test.describe('Section D4 — Notes, Safe Backup/Restore, Search TRACK_DA, Local Runtime Honesty, Mobile Draft & Visual Screenshots', () => {
  test('D4.1: Notes, bookmarks, protectNewerLocalProgress guard, corrupted JSON guard, legacy backup round-trip & live active inventory counts', async (
    {},
    testInfo,
  ) => {
    test.setTimeout(150_000);
    const profileDir = prepareIsolatedProfileDir('d4_storage_and_backup', true);
    const context = await chromium.launchPersistentContext(profileDir, {
      baseURL: ORIGIN,
      viewport: { width: 1366, height: 768 },
    });

    try {
      const page = context.pages()[0] ?? (await context.newPage());
      const pageErrors: string[] = [];
      page.on('pageerror', (err) => pageErrors.push(err.message));

      await resetIndexedDbViaUi(page);

      // 1. Live active counts check (135 active lessons, 460 exercises, 15 assessments, 10 projects, 15 labs; never mixing 542 archived into active lesson counts)
      await page.goto('/learn', { waitUntil: 'networkidle' });
      await expect(page.locator('main')).toContainText('135/135');
      await expect(page.locator('main')).not.toContainText('125/125');

      await page.goto('/resources', { waitUntil: 'networkidle' });
      await expect(page.locator('main')).not.toContainText('125 bài học');

      // 2. Bookmark + personal note on /learn/lesson-p01-02 -> verify on /notes & /dashboard stats
      await page.goto('/learn/lesson-p01-02', { waitUntil: 'networkidle' });
      await page.getByRole('button', { name: /Đánh dấu bài/i }).click();
      await expect(page.getByRole('button', { name: /Đã đánh dấu/i })).toBeVisible();
      await page.getByRole('button', { name: /Đánh dấu đã đọc/i }).click();

      const studentNote = 'Ghi chú D4 mới nhất: input() luôn trả str, phải ép int/float tường minh.';
      await page.getByLabel('Ghi chú cá nhân cho bài học').fill(studentNote);
      await page.getByRole('button', { name: /Lưu ghi chú vào IndexedDB/i }).click();
      await expect(page.getByText('Đã lưu ghi chú.')).toBeVisible();

      await page.goto('/notes', { waitUntil: 'networkidle' });
      await expect(page.locator('main')).toContainText(studentNote);
      await expect(page.locator('main')).toContainText('Đã đánh dấu');

      // Export current backup so we have a valid schema template, and also update userProfile.updatedAt to now
      await page.goto('/settings', { waitUntil: 'networkidle' });
      await page.locator('#profile-name').fill('Sinh viên Tiến độ Mới');
      await page.getByRole('button', { name: /Lưu cài đặt/i }).click();
      await expect(page.getByRole('status')).toContainText(/Đã lưu/i);

      const [download] = await Promise.all([
        page.waitForEvent('download'),
        page.getByRole('button', { name: /Xuất bản sao lưu JSON/i }).click(),
      ]);
      const currentBackupPath = testInfo.outputPath('current-newer-backup.json');
      await download.saveAs(currentBackupPath);
      const currentBundle = JSON.parse(fs.readFileSync(currentBackupPath, 'utf8')) as Record<
        string,
        unknown
      >;

      // 3. Build an OLDER backup bundle and verify protectNewerLocalProgress blocks accidental overwrite!
      const olderBundle = {
        ...currentBundle,
        exportedAt: '2025-01-01T00:00:00.000Z',
        userProfile: {
          ...(currentBundle.userProfile as Record<string, unknown>),
          displayName: 'Bản Sao Lưu Cũ 2025',
          updatedAt: '2025-01-01T00:00:00.000Z',
        },
        lessonProgress: [],
      };
      const olderBackupPath = testInfo.outputPath('older-stale-backup.json');
      writeFileSync(olderBackupPath, JSON.stringify(olderBundle, null, 2), 'utf8');

      await page.locator('input[type="file"]').setInputFiles(olderBackupPath);
      // Must NOT silently overwrite newer local progress — either shows alert or confirmation dialog
      await expect(
        page.locator('main [role="alert"], dialog[open]').first(),
      ).toContainText(/mới hơn|ghi đè/i);

      // Cancel any confirmation dialog if shown, then verify our newer local note & display name are untouched!
      const openDialog = page.locator('dialog[open]');
      if ((await openDialog.count()) > 0 && (await openDialog.isVisible())) {
        const cancelBtn = openDialog.getByRole('button', { name: /Hủy|Giữ tiến độ hiện tại/i }).first();
        if ((await cancelBtn.count()) > 0) {
          await cancelBtn.click();
        } else {
          await page.keyboard.press('Escape');
        }
      }

      await page.goto('/notes', { waitUntil: 'networkidle' });
      await expect(page.locator('main')).toContainText(studentNote);

      // 4. Corrupted JSON & incompatible schema error handling
      await page.goto('/settings', { waitUntil: 'networkidle' });
      const corruptedPath = testInfo.outputPath('corrupted.json');
      writeFileSync(corruptedPath, '{"schemaVersion": 1, broken_json', 'utf8');
      await page.locator('input[type="file"]').setInputFiles(corruptedPath);
      await expect(page.locator('main [role="alert"]')).toContainText(/lỗi cú pháp/i);

      // 5. Legacy backup round-trip (missing learningPath, mathMicroCheckAnswers, includeOptionalExtensions, completedProjects; has career-da-intern, L6 taint, projectReveals, notes)
      const legacyBundle = {
        schemaVersion: 1,
        exportedAt: '2026-12-01T00:00:00.000Z',
        curriculumVersion: currentBundle.curriculumVersion,
        userProfile: {
          id: 'learner-primary',
          displayName: 'Học viên Legacy Backup',
          weeklyBudgetMinutes: 420,
          activeCareerTargetId: 'career-da-intern',
          themePreference: 'system',
          onboardingCompleted: true,
          diagnosticResult: null,
          updatedAt: '2026-12-01T00:00:00.000Z',
        },
        lessonProgress: [
          {
            lessonId: 'lesson-p01-01',
            masteryState: 'LEARNING',
            viewedAt: '2026-12-01T00:00:00.000Z',
            completedReading: true,
            bookmarked: true,
            noteMarkdown: 'Ghi chú từ hồ sơ cũ bảo toàn nguyên vẹn',
            passedExerciseIds: [],
            independentSolveExerciseIds: [],
            lastScore: null,
            updatedAt: '2026-12-01T00:00:00.000Z',
          },
        ],
        codingAttempts: [],
        assessmentResults: [],
        skillEvidence: [],
        studySessions: [],
        reviewSchedules: [],
        completedProjectIds: ['mini-p01-cli-tracker'],
        projectMilestones: [],
        exerciseStates: [
          {
            exerciseId: 'ex-p01-01-debug-alias',
            lessonId: 'lesson-p01-01',
            maxHintLevelRevealed: 6,
            usedSolutionReveal: true,
            wrongChoiceAttempts: 0,
            updatedAt: '2026-12-01T00:00:00.000Z',
          },
        ],
        projectReveals: [
          {
            projectId: 'proj-1-image-classifier',
            unlocked: true,
            unlockedAt: '2026-12-01T00:00:00.000Z',
          },
        ],
      };
      const legacyPath = testInfo.outputPath('legacy-da-bundle.json');
      writeFileSync(legacyPath, JSON.stringify(legacyBundle, null, 2), 'utf8');

      // Reset first so DB has 0 local progress, then import legacy bundle cleanly
      await resetIndexedDbViaUi(page);
      await page.locator('input[type="file"]').setInputFiles(legacyPath);
      await expect(page.getByRole('status')).toContainText(/Đã khôi phục/i);

      // Verify L6 taint, notes, projectReveals, and DA career resolution all survived!
      await page.goto('/learn/lesson-p01-01', { waitUntil: 'networkidle' });
      await expect(page.getByText(/Đã mở(?: lời giải)? L6 — lưu vết lâu dài/i)).toBeVisible();
      await expect(page.getByLabel('Ghi chú cá nhân cho bài học')).toHaveValue(
        'Ghi chú từ hồ sơ cũ bảo toàn nguyên vẹn',
      );

      await page.goto('/projects/proj-1-image-classifier', { waitUntil: 'networkidle' });
      await page.getByRole('tab', { name: /Starter vs Reference/i }).click();
      await expect(page.getByRole('button', { name: /Mở khóa xem Reference Code/i })).toHaveCount(0);

      await page.goto('/roadmap', { waitUntil: 'networkidle' });
      await expect(page.locator('main a[href="/learn/lesson-da-01"]')).toBeVisible();

      expect(pageErrors).toEqual([]);
    } finally {
      await context.close();
    }
  });

  test('D4.2: Search TRACK_DA & p08-09..10, local runtimes have NO fake browser Run button, valid/invalid LOCAL_PYTHON_CPU receipts & mobile 3-tab draft', async () => {
    test.setTimeout(150_000);
    const profileDir = prepareIsolatedProfileDir('d4_search_local_mobile', true);
    const context = await chromium.launchPersistentContext(profileDir, {
      baseURL: ORIGIN,
      viewport: { width: 1366, height: 768 },
    });

    try {
      const page = context.pages()[0] ?? (await context.newPage());
      const pageErrors: string[] = [];
      page.on('pageerror', (err) => pageErrors.push(err.message));

      // 1. Global search finds TRACK_DA content & extension lessons lesson-p08-09..10 open cleanly
      await page.goto('/dashboard', { waitUntil: 'networkidle' });
      const searchInput = page.getByLabel(/Tìm bài học, bài tập/i);
      await searchInput.fill('Grain');
      const searchRegion = page.getByRole('region', { name: 'Kết quả tìm kiếm' });
      await expect(searchRegion).toBeVisible();
      await expect(searchRegion).toContainText(/Grain|DA 01/i);
      await searchInput.press('Escape');

      for (const extRoute of ['/learn/lesson-p08-09', '/learn/lesson-p08-10']) {
        const res = await page.goto(extRoute, { waitUntil: 'domcontentloaded' });
        expect(res?.status()).toBe(200);
        await expect(page.locator('main h1')).toBeVisible();
      }

      // 2. Local-runtime exercises MUST NOT render a fake browser "Chạy code" button!
      // 2a. LOCAL_PYTHON_CPU (/practice/ex-p02-06-coldstart-pandas-agg) + invalid/valid CLI receipt verification
      await page.goto('/practice/ex-p02-06-coldstart-pandas-agg', { waitUntil: 'networkidle' });
      await expect(page.getByRole('button', { name: /Chạy code/i })).toHaveCount(0);

      const tmpDir = mkdtempSync(path.join(tmpdir(), 'aiforge-e2e-d4-cpu-'));
      let pandasReceipt = '';
      try {
        const solPath = path.join(tmpDir, 'pandas_sol.py');
        writeFileSync(solPath, EX_P02_06_PANDAS_REF, 'utf8');
        const cli = spawnSync(
          'node',
          ['scripts/verify-exercise/verify.mjs', 'ex-p02-06-coldstart-pandas-agg', solPath],
          { cwd: process.cwd(), encoding: 'utf8' },
        );
        expect(cli.status, `verify-exercise failed: ${cli.stderr}\n${cli.stdout}`).toBe(0);
        pandasReceipt =
          (cli.stdout ?? '')
            .split(/\r?\n/)
            .map((l) => l.trim())
            .find((l) => l.startsWith('AIFORGE-RECEIPT-V1:ex-p02-06-coldstart-pandas-agg:')) ?? '';
        expect(pandasReceipt).toBeTruthy();
      } finally {
        rmSync(tmpDir, { recursive: true, force: true });
      }

      const cpuEditor = page.locator('#code-editor-ex-p02-06-coldstart-pandas-agg');
      const cpuReceiptInput = page.locator('#local-receipt-ex-p02-06-coldstart-pandas-agg');
      await cpuEditor.fill(EX_P02_06_PANDAS_REF);

      // Forged receipt rejected
      await cpuReceiptInput.fill(`${pandasReceipt.slice(0, -12)}ffffffffffff`);
      await page.getByRole('button', { name: /Xác minh biên lai cục bộ/i }).click();
      await expect(page.getByRole('status')).toContainText(/không khớp|không hợp lệ/i);

      // Authentic receipt accepted
      await cpuReceiptInput.fill(pandasReceipt);
      await page.getByRole('button', { name: /Xác minh biên lai cục bộ/i }).click();
      await expect(page.getByRole('status')).toContainText(/Đã xác minh biên lai cục bộ hợp lệ/i);

      // 2b. LOCAL_RTX4060_GPU (/practice/ex-p05-01-debug-zero-grad) -> NO browser Run button
      await page.goto('/practice/ex-p05-01-debug-zero-grad', { waitUntil: 'networkidle' });
      await expect(page.getByRole('button', { name: /Chạy code/i })).toHaveCount(0);

      // 2c. LOCAL_WSL2_DOCKER (/learn/lesson-p07-06 runnable example & /practice/ex-p07-06-mcq-milvus-arch) -> NO fake browser Run button on WSL2 panels
      await page.goto('/learn/lesson-p07-06', { waitUntil: 'networkidle' });
      await expect(
        page.locator('#lesson-section-explanation').getByRole('button', { name: /Chạy code/i }),
      ).toHaveCount(0);
      await page.goto('/practice/ex-p07-06-mcq-milvus-arch', { waitUntil: 'networkidle' });
      await expect(page.getByRole('button', { name: /Chạy code/i })).toHaveCount(0);

      // 3. Mobile 360x800 3-tab draft preservation on /practice/ex-p01-02-stdin-summary
      await page.setViewportSize({ width: 360, height: 800 });
      await page.goto('/practice/ex-p01-02-stdin-summary', { waitUntil: 'networkidle' });
      const mobileEditor = page.getByRole('textbox', { name: 'Trình soạn thảo mã Python' });
      const draftCode =
        '# Nháp D4 bảo toàn qua 3 tab mobile\nn = int(input())\nm = float(input())\nprint(f"Total: {n*m:.1f} min ({n*m/60:.1f}h)")';
      await mobileEditor.fill(draftCode);

      await page.getByRole('tab', { name: /Đề bài/i }).click();
      await expect(page.locator('.practice-problem-pane')).toBeVisible();
      await page.getByRole('tab', { name: /Kết quả/i }).click();
      await page.getByRole('tab', { name: 'Mã nguồn' }).click();
      await expect(mobileEditor).toHaveValue(draftCode);

      expect(pageErrors).toEqual([]);
    } finally {
      await context.close();
    }
  });

  test('D4.3: Visual & Responsive Audit (360x800 & 1366x768 + Dark Mode) on dashboard, roadmap, lesson, coding with zero overflow, zero covered buttons & zero Monaco/Pyodide on /dashboard', async () => {
    test.setTimeout(150_000);
    const profileDir = prepareIsolatedProfileDir('d4_visual_audit', true);
    const context = await chromium.launchPersistentContext(profileDir, {
      baseURL: ORIGIN,
      viewport: { width: 1366, height: 768 },
    });

    try {
      const page = context.pages()[0] ?? (await context.newPage());
      const pageErrors: string[] = [];
      const consoleErrors: string[] = [];
      const dashboardHeavyRequests: string[] = [];
      let watchingDashboard = false;

      page.on('pageerror', (err) => pageErrors.push(err.message));
      page.on('console', (msg) => {
        if (msg.type() === 'error') consoleErrors.push(msg.text());
      });
      page.on('request', (req) => {
        if (watchingDashboard && /monaco|pyodide/i.test(req.url())) {
          dashboardHeavyRequests.push(req.url());
        }
      });

      const targets = [
        { key: 'dashboard', route: '/dashboard' },
        { key: 'roadmap', route: '/roadmap' },
        { key: 'lesson', route: '/learn/lesson-p03-01' },
        { key: 'coding', route: '/practice/ex-p01-02-stdin-summary' },
      ] as const;

      const viewports = [
        { label: '1366x768', width: 1366, height: 768 },
        { label: '360x800', width: 360, height: 800 },
      ] as const;

      // Light mode across 1366x768 & 360x800
      for (const vp of viewports) {
        await page.setViewportSize({ width: vp.width, height: vp.height });
        for (const t of targets) {
          watchingDashboard = t.key === 'dashboard';
          await page.goto(t.route, { waitUntil: 'networkidle' });
          if (t.key === 'dashboard') {
            await expect(page.getByRole('heading', { name: 'Bàn học' })).toBeVisible();
          }
          watchingDashboard = false;

          await assertCleanLayoutAndHitTargets(page, `${t.route} (${vp.label} light)`);
          await page.screenshot({
            path: path.join(ARTIFACT_SCREENSHOT_DIR, `d4_${t.key}_${vp.label}.png`),
            fullPage: false,
          });
        }
      }

      // Dark mode at 1366x768 & 360x800
      await page.setViewportSize({ width: 1366, height: 768 });
      await page.goto('/dashboard', { waitUntil: 'networkidle' });
      await page.getByRole('button', { name: /^Tối$|Giao diện Tối/i }).click();
      await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');

      for (const t of targets) {
        await page.setViewportSize({ width: 1366, height: 768 });
        watchingDashboard = t.key === 'dashboard';
        await page.goto(t.route, { waitUntil: 'networkidle' });
        watchingDashboard = false;
        await assertCleanLayoutAndHitTargets(page, `${t.route} (1366x768 dark)`);
        await page.screenshot({
          path: path.join(ARTIFACT_SCREENSHOT_DIR, `d4_${t.key}_dark_1366x768.png`),
          fullPage: false,
        });

        await page.setViewportSize({ width: 360, height: 800 });
        await assertCleanLayoutAndHitTargets(page, `${t.route} (360x800 dark)`);
      }

      expect(dashboardHeavyRequests).toEqual([]);
      expect(pageErrors).toEqual([]);
      expect(consoleErrors).toEqual([]);
    } finally {
      await context.close();
    }
  });
});
