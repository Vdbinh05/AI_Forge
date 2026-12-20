import { spawnSync } from 'node:child_process';
import { cpSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { test, expect } from '@playwright/test';
import { seedPriorCurriculumProgress } from './curriculumFixture';

test.describe('Milestone 5 — Additional Required Browser Flows (Flows 20–28)', () => {
  test('Flows 20-23, 25-28: Failed gate -> retake, SM-2 queue, keyboard nav, search, settings clamp, flashcard SM-2, project->career evidence & safe links', async ({
    page,
  }) => {
    const pageErrors: string[] = [];
    const consoleErrors: string[] = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });

    // Reset clean IndexedDB state
    await page.goto('/settings', { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: /Xóa toàn bộ tiến độ/i }).click();
    await page.getByRole('button', { name: /Đồng ý xóa toàn bộ/i }).click();
    await expect(page.getByRole('status')).toContainText(/đặt lại toàn bộ/i);

    // Flow 22: Keyboard accessibility (skip link, Tab navigation, Escape closes <dialog>)
    await page.goto('/settings', { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: /Xóa toàn bộ tiến độ/i }).click();
    await expect(page.locator('dialog[open]')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.locator('dialog[open]')).toBeHidden();

    const skipHref = await page.getByRole('link', { name: /Bỏ qua thanh điều hướng/i }).getAttribute('href');
    expect(skipHref).toBe('#main-content');
    await expect(page.locator('#main-content')).toBeVisible();

    // Flow 25: Settings budget clamping (500 -> clamped to 420) + dark theme persistence across F5
    await page.locator('#profile-name').fill('Sinh vien M5');
    await page.locator('#profile-budget').fill('500');
    await page.locator('#profile-theme').selectOption('dark');
    // Submit via JS form or button directly since number input max=420 validates HTML5
    await page.evaluate(() => {
      const inp = document.querySelector('#profile-budget') as HTMLInputElement | null;
      if (inp) inp.max = '999';
    });
    await page.getByRole('button', { name: /Lưu cài đặt/i }).click();
    await expect(page.getByRole('status')).toContainText('Đã lưu cài đặt hồ sơ học tập.');
    await page.reload({ waitUntil: 'networkidle' });
    await expect(page.locator('#profile-name')).toHaveValue('Sinh vien M5');
    await expect(page.locator('#profile-budget')).toHaveValue('420');
    await page.locator('#profile-theme').selectOption('light');
    await page.getByRole('button', { name: /Lưu cài đặt/i }).click();

    // Flow 20: Failed Mastery Gate -> Remediation explanations -> Retake & Pass
    await seedPriorCurriculumProgress(page, 'assess-p01-mastery');
    await page.goto('/assessments/assess-p01-mastery', { waitUntil: 'networkidle' });
    await page.locator('fieldset', { hasText: 'Câu 1/5' }).getByRole('radio').nth(1).check(); // wrong
    await page.locator('fieldset', { hasText: 'Câu 2/5' }).getByRole('checkbox').nth(1).check(); // wrong
    await page.getByLabel('Đáp án số cho câu 3').fill('0'); // wrong
    await page.getByLabel('Giải thích tự viết câu 4').fill('Chưa rõ'); // <12 chars wrong
    await page.getByRole('button', { name: /Nộp bài kiểm tra/i }).click();

    await expect(page.getByText(/0% — CHƯA ĐẠT \(CẦN ÔN LẠI\)/i)).toBeVisible();
    await expect(page.getByLabel('Kết quả bài kiểm tra')).toBeInViewport();
    await expect(page.locator('main')).toContainText('Câu 1: Sai');
    await expect(page.locator('main')).toContainText(
      'Ôn lại bài học gắn trực tiếp với các câu chưa đạt trước khi thi lại:',
    );
    await expect(page.getByRole('link', { name: /Luyện bài tập bổ trợ/i })).toBeVisible();

    // Dashboard keeps all 16 Phase 1 lessons at PRACTICED (only Phase 0 lesson-p00-01 is Mastered from diagnostic)
    await page.goto('/dashboard', { waitUntil: 'networkidle' });
    await expect(page.locator('main')).toContainText('1 đạt Mastered');
    await expect(page.locator('main')).toContainText('16 đã thực hành');

    // Retake assess-p01-mastery and pass 100%
    await page.goto('/assessments/assess-p01-mastery', { waitUntil: 'networkidle' });
    await page.locator('fieldset', { hasText: 'Câu 1/5' }).getByRole('radio').nth(0).check();
    const q2 = page.locator('fieldset', { hasText: 'Câu 2/5' });
    await q2.getByRole('checkbox').nth(0).check();
    await q2.getByRole('checkbox').nth(2).check();
    await q2.getByRole('checkbox').nth(3).check();
    await page.getByLabel('Đáp án số cho câu 3').fill('-4');
    await page
      .getByLabel('Giải thích tự viết câu 4')
      .fill('0.0 là falsy nên if not lr bỏ sót 0.0, còn is None kiểm tra đúng None.');
    await page
      .getByLabel('Mã Python cho câu 5')
      .fill(
        'def safe_mean(values):\n    if values is None or len(values) == 0:\n        return 0.0\n    return sum(values) / len(values)\n',
      );
    await page.getByRole('button', { name: /Chạy & Kiểm tra Test Case/i }).click();
    await expect(page.getByText(/Đạt 3\/3 test cases/i)).toBeVisible({ timeout: 30_000 });
    await page.getByRole('button', { name: /Nộp bài kiểm tra/i }).click();
    await expect(page.getByText(/100% — ĐẠT CỔNG MASTERY/i)).toBeVisible();

    // Flow 21 & 26: English SM-2 flashcard reveal + rating, mobile 390x844 overflow & prefix guard (UX-M5-01), then /notes SM-2 lapse + recall
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/english', { waitUntil: 'networkidle' });
    const engOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
    expect(engOverflow).toBe(false);
    const firstOptionText = await page
      .getByLabel('Chọn bài đọc tiếng Anh Track B')
      .locator('option')
      .first()
      .innerText();
    expect(firstOptionText).not.toMatch(/^Tuần\s+\d+:\s*Tuần\s+\d+/i);
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.getByRole('button', { name: /Lật mặt xem nghĩa/i }).click();
    await expect(page.locator('main')).toContainText('Liên hệ C++:');
    await page.getByRole('button', { name: /Nhớ tốt/i }).click();
    await expect(page.locator('main')).toContainText(/Đã cập nhật lịch ôn/i);

    await page.goto('/notes', { waitUntil: 'networkidle' });
    await expect(page.locator('main')).toContainText(/Hàng đợi Spaced Repetition \(2 mục\)/i);
    await page.getByRole('button', { name: /Quên \(1 ngày\)/i }).first().click();
    await expect(page.locator('main')).toContainText('Interval: 1 ngày');
    await page.getByRole('button', { name: /Nhớ tốt/i }).first().click();

    // Flow 23: Global Search navigates to matching lesson
    const searchInput = page.getByLabel(/Tìm bài học, bài tập/i);
    await searchInput.fill('PyTorch');
    const searchRegion = page.getByRole('region', { name: 'Kết quả tìm kiếm' });
    await expect(searchRegion).toBeVisible();
    const firstSearchLink = searchRegion.locator('a').first();
    const expectedSearchHref = await firstSearchLink.getAttribute('href');
    expect(expectedSearchHref).toBeTruthy();
    await firstSearchLink.click();
    await expect(page).toHaveURL(new RegExp(`${expectedSearchHref!.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`));

    // Flow 27: Gated Project completion (AUD-03: milestones + unittest receipt) -> /career live evidence update + clean hardware labels & no raw backticks (UX-M5-02, UX-M5-04)
    await page.goto('/career');
    await expect(page.locator('main')).toContainText('Dự án đã hoàn thành: 1');
    await page.goto('/projects/proj-1-image-classifier', { waitUntil: 'networkidle' });
    const projMainText = await page.locator('main').innerText();
    expect(projMainText).not.toContain('isEstimate:');
    expect(projMainText).not.toContain('projectId:');
    expect(projMainText).not.toContain('`.venv`');

    // Negative gate 1: 0/5 milestones blocks completion
    await page.getByRole('button', { name: /Đánh dấu hoàn thành dự án/i }).click();
    await expect(page.locator('main [role="alert"]')).toContainText(/Cần hoàn thành đủ/i);
    await expect(page.getByRole('button', { name: /Đánh dấu hoàn thành dự án/i })).toBeVisible();

    // Check all milestones, then verify Negative gate 2 (empty or failing unittest receipt stays blocked)
    await page.getByRole('tab', { name: /Mốc & Rubric/i }).click();
    const milestoneCheckboxes = page.locator('main input[type="checkbox"]');
    const milestoneCount = await milestoneCheckboxes.count();
    expect(milestoneCount).toBe(3);
    for (let i = 0; i < milestoneCount; i++) {
      await milestoneCheckboxes.nth(i).check();
    }
    await page.getByRole('button', { name: /Đánh dấu hoàn thành dự án/i }).click();
    await expect(page.locator('main [role="alert"]')).toContainText(/AIFORGE-PROJECT-RECEIPT-V1/);

    const verifyInput = page.locator('#proj-verify-proj-1-image-classifier');
    await verifyInput.fill('Ran 2 tests in 0.01s\nFAILED (failures=1)');
    await page.getByRole('button', { name: /Đánh dấu hoàn thành dự án/i }).click();
    await expect(page.locator('main [role="alert"]')).toContainText(/AIFORGE-PROJECT-RECEIPT-V1/);

    // V3-ACAD-009: Plain-text spoofed unittest output MUST be rejected
    await verifyInput.fill('Ran 10 tests in 0.08s\n\nOK');
    await page.getByRole('button', { name: /Đánh dấu hoàn thành dự án/i }).click();
    await expect(page.locator('main [role="alert"]')).toContainText(/AIFORGE-PROJECT-RECEIPT-V1/);

    // Authentic signed receipt from external learner workspace (--workspace-dir) unlocks completion (--target reference is blocked with exit 3)
    const refBlocked = spawnSync(
      'node',
      ['scripts/verify-projects/verify.mjs', '--receipt', 'proj-1-image-classifier', '--target', 'reference'],
      { cwd: process.cwd(), encoding: 'utf8' },
    );
    expect(refBlocked.status).toBe(3);

    const tmpWorkspace = mkdtempSync(path.join(tmpdir(), 'aiforge-e2e-proj1-'));
    let signedProjectReceipt = '';
    try {
      cpSync(path.join(process.cwd(), 'projects/project-1-image-classifier/reference'), tmpWorkspace, {
        recursive: true,
      });
      const projCli = spawnSync(
        'node',
        ['scripts/verify-projects/verify.mjs', '--receipt', 'proj-1-image-classifier', '--workspace-dir', tmpWorkspace],
        { cwd: process.cwd(), encoding: 'utf8' },
      );
      expect(projCli.status, `verify:project CLI failed: ${projCli.stderr}\n${projCli.stdout}`).toBe(0);
      signedProjectReceipt =
        (projCli.stdout ?? '')
          .split(/\r?\n/)
          .map((line) => line.trim())
          .find((line) => line.startsWith('AIFORGE-PROJECT-RECEIPT-V1:proj-1-image-classifier:')) ?? '';
      expect(signedProjectReceipt).toBeTruthy();
    } finally {
      rmSync(tmpWorkspace, { recursive: true, force: true });
    }

    await verifyInput.fill(signedProjectReceipt);
    await page.getByRole('button', { name: /Đánh dấu hoàn thành dự án/i }).click();
    await expect(page.getByRole('button', { name: /Đã nghiệm thu/i })).toBeVisible();
    await page.goto('/career', { waitUntil: 'networkidle' });
    await expect(page.locator('main')).toContainText('Dự án đã hoàn thành: 2');
    await expect(page.locator('main')).toContainText('Dự án nghiệm thu: 1/2');
    await expect(page.locator('main')).toContainText('Dự án nghiệm thu: 1/3');

    // Flow 28: External links on /resources have safe https:// URLs and rel="noopener noreferrer"
    await page.goto('/resources', { waitUntil: 'networkidle' });
    const extLinks = page.locator('main a[target="_blank"]');
    const extCount = await extLinks.count();
    expect(extCount).toBe(50);
    for (let i = 0; i < Math.min(10, extCount); i++) {
      const href = await extLinks.nth(i).getAttribute('href');
      const rel = await extLinks.nth(i).getAttribute('rel');
      expect(href).toMatch(/^https?:\/\//);
      expect(rel).toContain('noopener');
      expect(rel).toContain('noreferrer');
    }

    // Flow 24: Offline L1-L6 hints on /practice without AI API + real Pyodide Worker blocks `import js` & `urllib.request`
    await page.goto('/practice/ex-p01-01-debug-alias', { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: /Mở gợi ý cấp L1/i }).click();
    await expect(page.locator('main')).toContainText('L1 ·');

    await page.goto('/playground', { waitUntil: 'networkidle' });
    const pgEditor = page.locator('#code-editor-playground');
    await pgEditor.fill('import js\nprint(js)\n');
    await page.getByRole('button', { name: /Chạy code/i }).click();
    await expect(page.locator('main')).toContainText(/bị chặn trong sandbox trình duyệt/i, {
      timeout: 30_000,
    });

    await pgEditor.fill('import urllib.request\nprint("bad")\n');
    await page.getByRole('button', { name: /Chạy code/i }).click();
    await expect(page.locator('main')).toContainText(/bị chặn trong sandbox trình duyệt/i, {
      timeout: 30_000,
    });

    expect(pageErrors).toEqual([]);
    expect(consoleErrors).toEqual([]);
  });
});
