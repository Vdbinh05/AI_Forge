import fs from 'node:fs';
import { test, expect, chromium } from '@playwright/test';
import { prepareIsolatedProfileDir, resetIndexedDbViaUi } from './swarmTestHelpers';

const ORIGIN = process.env.BASE_URL ?? 'http://127.0.0.1:3000';

test.describe('Wave 6C — Closed-Loop Persistence (Monaco Draft F5, Multi-Tab Settings & Note Conflict, English ?q= + Summary, -p1 Route & HTTP 404)', () => {
  test('persists Monaco draftCode across F5, isolates multi-tab Settings/Notes with conflict alert, filters /english?q= + saves reading summary, and resolves -p1 vs real HTTP 404', async () => {
    test.setTimeout(150_000);
    const profileDir = prepareIsolatedProfileDir('wave6c_closed_loop_persistence', true);
    const context = await chromium.launchPersistentContext(profileDir, {
      baseURL: ORIGIN,
      viewport: { width: 1366, height: 768 },
    });

    try {
      const pageA = context.pages()[0] ?? (await context.newPage());
      const pageErrors: string[] = [];
      pageA.on('pageerror', (err) => pageErrors.push(err.message));

      await resetIndexedDbViaUi(pageA);

      // 1. Type draft inside real Monaco Editor -> wait debounce -> F5 reload -> draftCode restored intact
      await pageA.goto('/practice/ex-p00-01-hello-budget', { waitUntil: 'networkidle' });
      await pageA.getByRole('button', { name: 'Mở Monaco Editor' }).click();
      const monacoRoot = pageA.locator('.monaco-editor').first();
      await expect(monacoRoot).toBeVisible({ timeout: 25_000 });

      await monacoRoot.click({ position: { x: 80, y: 24 } });
      await pageA.keyboard.press('Control+A');
      await pageA.keyboard.press('Backspace');
      const draftMarker = '# WAVE6C_MONACO_DRAFT_SURVIVES_F5\ndef remaining_budget(spent_minutes):\n    return max(0, 420 - spent_minutes)';
      await pageA.keyboard.insertText(draftMarker);

      // Wait for >=800ms anti-write-storm debounce to commit to IndexedDB
      await pageA.waitForTimeout(1100);

      await pageA.reload({ waitUntil: 'networkidle' });
      const plainEditorAfterReload = pageA.getByRole('textbox', {
        name: 'Trình soạn thảo mã Python',
      });
      await expect(plainEditorAfterReload).toHaveValue(
        new RegExp('WAVE6C_MONACO_DRAFT_SURVIVES_F5'),
      );

      // Switch back to Monaco after F5 and verify Monaco also hydrates the exact draft
      await pageA.getByRole('button', { name: 'Mở Monaco Editor' }).click();
      await expect(pageA.locator('.monaco-editor').first()).toContainText(
        'WAVE6C_MONACO_DRAFT_SURVIVES_F5',
      );

      // Also verify lesson-p00-01 shows >= 1 official source (ISS-17-004 regression lock)
      await pageA.goto('/learn/lesson-p00-01', { waitUntil: 'networkidle' });
      await expect(
        pageA.getByRole('heading', { name: /Tài liệu tra cứu chính thức/i }),
      ).toBeVisible();
      const sourceLinksCount = await pageA
        .locator('section', { hasText: /Tài liệu tra cứu chính thức/i })
        .locator('a[href^="https://"]')
        .count();
      expect(sourceLinksCount).toBeGreaterThanOrEqual(1);

      // 2. Multi-tab isolation: Tab A switches path to DATA_ANALYST while Tab B (already open on /settings) only saves Dark theme -> DATA_ANALYST preserved!
      const pageB = await context.newPage();
      pageB.on('pageerror', (err) => pageErrors.push(err.message));

      await pageA.goto('/settings', { waitUntil: 'networkidle' });
      await pageB.goto('/settings', { waitUntil: 'networkidle' });

      // Tab A switches to DATA_ANALYST and saves
      await pageA.locator('input[type="radio"][value="DATA_ANALYST"]').check({ force: true });
      await pageA.getByRole('button', { name: /Lưu cài đặt/i }).click();
      await expect(pageA.getByRole('status')).toContainText(/Phân tích Dữ liệu|Đã lưu/i);

      // Tab B only changes themePreference to 'dark' and clicks Save -> must NOT overwrite Tab A's DATA_ANALYST!
      await pageB.selectOption('#profile-theme', 'dark');
      await pageB.getByRole('button', { name: /Lưu cài đặt/i }).click();
      await expect(pageB.getByRole('status')).toContainText(/Đã lưu/i);

      await pageA.reload({ waitUntil: 'networkidle' });
      await expect(pageA.locator('input[type="radio"][value="DATA_ANALYST"]')).toBeChecked();
      await expect(pageA.locator('#profile-theme')).toHaveValue('dark');

      // 3. Multi-tab note conflict detection on /learn/lesson-p01-01
      await pageA.goto('/learn/lesson-p01-01', { waitUntil: 'networkidle' });
      const noteBoxA = pageA.getByLabel('Ghi chú cá nhân cho bài học');
      await noteBoxA.fill('Ghi chú gốc ban đầu v1');
      await pageA.getByRole('button', { name: /Lưu ghi chú vào IndexedDB/i }).click();
      await expect(pageA.getByText('Đã lưu ghi chú.')).toBeVisible();

      // Open Tab B so both tabs load base revision v1 (`loadedNoteUpdatedAtRef` = v1 timestamp)
      await pageB.goto('/learn/lesson-p01-01', { waitUntil: 'networkidle' });
      const noteBoxB = pageB.getByLabel('Ghi chú cá nhân cho bài học');
      await expect(noteBoxB).toHaveValue('Ghi chú gốc ban đầu v1');

      // Make Tab B dirty on revision v1 BEFORE Tab A commits revision v2
      await noteBoxB.fill('Bản nháp ghi chú đang gõ dở trên Tab B');

      await pageA.waitForTimeout(25);
      await noteBoxA.fill('Ghi chú mới hơn đã lưu từ Tab A');
      await pageA.getByRole('button', { name: /Lưu ghi chú vào IndexedDB/i }).click();
      await expect(pageA.getByText('Đã lưu ghi chú.')).toBeVisible();

      // Now Tab B attempts a normal save -> must detect multi-tab conflict instead of silently clobbering Tab A!
      await pageB.getByRole('button', { name: /Lưu ghi chú vào IndexedDB/i }).click();
      const conflictAlert = pageB.locator('[role="alert"]', {
        hasText: /Phát hiện cập nhật từ tab khác/i,
      });
      await expect(conflictAlert).toBeVisible();

      // Clicking "Tải bản mới từ tab kia" reconciles cleanly
      await conflictAlert.getByRole('button', { name: /Tải bản mới từ tab kia/i }).click();
      await expect(noteBoxB).toHaveValue('Ghi chú mới hơn đã lưu từ Tab A');
      await pageB.close();

      // 4. /english?q=... filters glossary AND reading summary persists across F5
      await pageA.goto('/english?q=Broadcasting', { waitUntil: 'networkidle' });
      const glossarySearchInput = pageA.getByLabel('Tìm thuật ngữ');
      await expect(glossarySearchInput).toHaveValue('Broadcasting');
      const glossarySection = pageA.locator('#english-glossary-section');
      await expect(glossarySection).toContainText(/Broadcasting/i);
      const filteredCards = await glossarySection.locator('article').count();
      expect(filteredCards).toBeGreaterThanOrEqual(1);
      expect(filteredCards).toBeLessThan(30);

      const summaryInput = pageA.getByLabel('Tự tóm tắt bài đọc');
      const summaryDraft =
        'Tóm tắt lưu bền vững qua F5: đọc traceback Python từ dòng cuối cùng lên để xác định loại ngoại lệ và dòng gây lỗi.';
      await summaryInput.fill(summaryDraft);
      await expect(pageA.getByText(/Đã lưu tự động vào bộ nhớ cục bộ/i)).toBeVisible({
        timeout: 10_000,
      });

      await pageA.reload({ waitUntil: 'networkidle' });
      await expect(pageA.getByLabel('Tự tóm tắt bài đọc')).toHaveValue(summaryDraft);

      // 5. Split-part suffix `-p1` & `__part1` open canonical Project page (200), while invalid slug returns real HTTP 404 (`not-found.tsx`)
      const projPartRes = await pageA.goto('/projects/proj-1-image-classifier-p1', {
        waitUntil: 'networkidle',
      });
      expect(projPartRes?.status()).toBe(200);
      await expect(pageA.locator('main h1')).toBeVisible();

      const missingLessonRes = await pageA.goto('/learn/lesson-khong-ton-tai-9999', {
        waitUntil: 'domcontentloaded',
      });
      expect(missingLessonRes?.status()).toBe(404);
      await expect(pageA.locator('main')).toContainText(/HTTP 404/i);
      await expect(
        pageA.locator('main').getByRole('link', { name: /Về Bàn học/i }),
      ).toHaveAttribute('href', '/dashboard');

      expect(pageErrors).toEqual([]);
    } finally {
      await context.close();
      fs.rmSync(profileDir, { recursive: true, force: true });
    }
  });
});
