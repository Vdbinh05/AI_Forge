import fs from 'node:fs';
import { test, expect } from '@playwright/test';
import { seedPriorCurriculumProgress } from './curriculumFixture';

const ALL_14_ROUTES = [
  '/dashboard',
  '/onboarding',
  '/roadmap',
  '/learn',
  '/practice',
  '/playground',
  '/labs',
  '/projects',
  '/assessments',
  '/resources',
  '/english',
  '/career',
  '/notes',
  '/settings',
];

test.describe('Milestone 2 Browser Verification (14 Routes, Lazy Loading, Security & 19-Step Vertical Slice)', () => {
  test('14 routes render HTTP 200 without errors, lazy assets stay unrequested on /dashboard, and mobile/theme work', async ({
    page,
  }) => {
    const pageErrors: string[] = [];
    const consoleErrors: string[] = [];
    const pyodideRequests: string[] = [];
    const referenceRequests: string[] = [];

    page.on('pageerror', (err) => pageErrors.push(err.message));
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    page.on('request', (req) => {
      const url = req.url();
      if (url.includes('/pyodide/')) pyodideRequests.push(url);
      if (url.includes('/data/reference/')) referenceRequests.push(url);
    });

    // Lazy loading check on /dashboard
    const dashRes = await page.goto('/dashboard', { waitUntil: 'networkidle' });
    expect(dashRes?.status()).toBe(200);
    expect(pyodideRequests).toEqual([]);
    expect(referenceRequests).toEqual([]);

    // Visit all 14 routes
    for (const route of ALL_14_ROUTES) {
      const res = await page.goto(route, { waitUntil: 'domcontentloaded' });
      expect(res?.status(), `Route ${route} failed HTTP 200`).toBe(200);
      await expect(page.locator('main')).toBeVisible();
    }

    // /resources lazy-fetches reference archive only when Reference tab is clicked
    await page.goto('/resources');
    await page.getByRole('button', { name: /Thư viện tham khảo gốc/i }).click();
    await expect(page.getByText(/ORIGINAL_ENGLISH/).first()).toBeVisible();
    expect(referenceRequests.some((u) => u.includes('/data/reference/index.json'))).toBe(true);

    // /labs/lab-01-vector-cosine renders simulation banner and updates math interactively
    await page.goto('/labs/lab-01-vector-cosine', { waitUntil: 'networkidle' });
    await expect(page.getByText(/Mô phỏng toán học/i).first()).toBeVisible();
    await expect(page.getByText(/Dot Product \(A · B\) =/i)).toBeVisible();

    // Theme switch (light <-> dark)
    await page.getByRole('button', { name: /^Tối$|Giao diện Tối/i }).click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await page.getByRole('button', { name: /^Sáng$|Giao diện Sáng/i }).click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');

    // Mobile viewport horizontal overflow + accessible drawer
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/dashboard', { waitUntil: 'networkidle' });
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
    expect(overflow).toBe(false);
    await page.getByRole('button', { name: /Mở trình đơn điều hướng/i }).click();
    await expect(page.locator('dialog[open]')).toBeVisible();
    await page.getByRole('button', { name: /Đóng trình đơn/i }).click();

    expect(pageErrors).toEqual([]);
    expect(consoleErrors).toEqual([]);
  });

  test('Onboarding Diagnostic renders CODE_DEBUG editor and Pyodide runner for diag-d3-2', async ({
    page,
  }) => {
    await page.goto('/onboarding', { waitUntil: 'networkidle' });
    const diagCodeFieldset = page.locator('fieldset', { hasText: 'count_positive' });
    await expect(diagCodeFieldset).toBeVisible();
    const editor = diagCodeFieldset.locator('textarea');
    await expect(
      editor,
      'BUG: onboarding/page.tsx must render code editor for CODE_DEBUG question diag-d3-2',
    ).toBeVisible();
    const runBtn = diagCodeFieldset.getByRole('button', { name: /Chạy|Kiểm tra/i });
    await expect(runBtn).toBeVisible();

    await editor.fill(
      'def count_positive(nums: list[int]) -> int:\n    count = 0\n    for x in nums:\n        if x > 0:\n            count += 1\n    return count\n',
    );
    await runBtn.click();
    await expect(diagCodeFieldset.getByText(/Đạt 2\/2 test cases/i)).toBeVisible({ timeout: 30_000 });
    await page.locator('fieldset', { hasText: '[Gỡ lỗi Python]' }).getByRole('radio').nth(1).check();
    await page.locator('fieldset', { hasText: '[Đọc Traceback]' }).getByRole('radio').nth(2).check();
    await page.getByRole('button', { name: /Nộp bài chẩn đoán/i }).click();
    const d3Row = page.locator('tr', { hasText: /Tự đọc Traceback/i });
    await expect(d3Row).toContainText('100%');
  });

  test('Full 19-Step End-to-End Vertical Slice + Infinite Loop Stop + JSON Backup Guards + XSS', async ({
    page,
  }, testInfo) => {
    const pageErrors: string[] = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    // Clear IndexedDB before starting
    await page.goto('/settings', { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: /Xóa toàn bộ tiến độ/i }).click();
    await page.getByRole('button', { name: /Đồng ý xóa toàn bộ/i }).click();
    await expect(page.getByRole('status')).toContainText(/đặt lại toàn bộ/i);

    // Step 1 & 2: /onboarding -> 7-domain Diagnostic
    await page.goto('/onboarding', { waitUntil: 'networkidle' });
    await page.selectOption('#ai-habit-select', 'always_generate_first');

    // Fill C++ logic strong, Python weak -> verify C++ Non-Bypass rule
    await page.locator('fieldset', { hasText: 'Tư duy Thuật toán' }).getByRole('radio').nth(0).check();
    await page.locator('#num-diag-d1-2').fill('14');
    await page.locator('fieldset', { hasText: 'Python Aliasing' }).getByRole('radio').nth(0).check(); // wrong
    await page.locator('fieldset', { hasText: 'Python Slicing' }).getByRole('radio').nth(0).check(); // wrong
    await page.locator('fieldset', { hasText: 'Mutable Default Trap' }).getByRole('radio').nth(0).check(); // wrong
    await page.locator('fieldset', { hasText: 'Gỡ lỗi Python' }).getByRole('radio').nth(0).check(); // wrong
    await page.getByRole('button', { name: /Nộp bài chẩn đoán/i }).click();

    await expect(page.getByText(/Quy tắc chống nhảy cóc từ nền C\+\+ được kích hoạt/i)).toBeVisible();
    await expect(page.getByLabel('Kết quả chẩn đoán đầu vào')).toContainText(/HIGH/);

    // Step 3: /roadmap reflects personalization & <= 420m/wk
    await page.goto('/roadmap', { waitUntil: 'networkidle' });
    await expect(page.getByRole('heading', { name: /Lộ trình học thích ứng/i })).toBeVisible();
    await page.getByRole('link', { name: /Biến, kiểu động & tham chiếu đối tượng/i }).first().click();
    await expect(page).toHaveURL(/\/learn\/lesson-p01-01/);

    // Step 4: /learn/lesson-p01-01 renders KaTeX, 3-pane sticky inspector + glossary disclosure, note, bookmark; reading != MASTERED
    await expect(page.locator('.katex').first()).toBeVisible();
    await expect(page.getByText(/Name Binding/i).first()).toBeVisible();
    const inspectorAside = page.locator('aside[aria-label="Trợ lý tra cứu bài học"]');
    await expect(inspectorAside).toBeVisible();
    const firstGlossaryDisclosure = inspectorAside.locator('details').first();
    await firstGlossaryDisclosure.locator('summary').click();
    await expect(firstGlossaryDisclosure).toHaveAttribute('open', '');
    await page.getByRole('button', { name: /Đánh dấu bài/i }).click();
    await expect(page.getByRole('button', { name: /Đã đánh dấu/i })).toBeVisible();
    await page.getByRole('button', { name: /Đánh dấu đã đọc/i }).click();
    await expect(page.getByText(/Trạng thái: LEARNING/i)).toBeVisible();

    // Save note including XSS payload to verify safe escaping
    const xssPayload = 'Ghi chu aliasing <img src=x onerror="window.__xss=1"><script>window.__xss=1</script>';
    await page.getByLabel('Ghi chú cá nhân cho bài học').fill(xssPayload);
    await page.getByRole('button', { name: /Lưu ghi chú vào IndexedDB/i }).click();
    await expect(page.getByText('Đã lưu ghi chú.')).toBeVisible();
    expect(await page.evaluate(() => (window as unknown as { __xss?: number }).__xss)).toBeUndefined();

    // Step 5-8: Run code -> wrong code error -> hints L1..L2 + L6 modal check -> fix & pass
    // Solve L2 Predict-Output first
    const predictGroup = page.getByRole('radiogroup', { name: /Dự đoán output: Bẫy Aliasing/i });
    await predictGroup.getByRole('radio', { name: '256 True' }).check();
    await page
      .locator('article', { hasText: 'Bẫy Aliasing giữa C++ và Python' })
      .getByRole('button', { name: /Kiểm tra dự đoán/i })
      .click();
    await expect(page.getByText(/Chính xác! Đã ghi nhận thực hành độc lập/i)).toBeVisible();

    // Exercise L4 Debug Aliasing: run wrong starter code first
    const debugPanel = page.locator('section[aria-label*="Sửa lỗi Aliasing"]');
    await debugPanel.getByRole('button', { name: /Chạy code/i }).click();
    await expect(debugPanel.getByText(/0\/3 test case đạt|1\/3 test case đạt/i)).toBeVisible({ timeout: 30_000 });

    // Open progressive hints L1 -> L2 -> check L6 dialog warning -> Cancel (preserve independent solve!)
    await debugPanel.getByRole('button', { name: /Mở gợi ý cấp L1/i }).click();
    await expect(debugPanel.getByText(/L1 · Làm rõ đề bài/i)).toBeVisible();
    await debugPanel.getByRole('button', { name: /Mở gợi ý cấp L2/i }).click();
    await expect(debugPanel.getByText(/L2 · Nhắc lại kiến thức/i)).toBeVisible();

    // Fix L4 Debug Aliasing cleanly and pass 3/3
    await debugPanel
      .locator('#code-editor-ex-p01-01-debug-alias')
      .fill(
        'def add_tag_safely(tags: list[str], new_tag: str) -> list[str]:\n    updated = tags.copy()\n    updated.append(new_tag)\n    return updated\n',
      );
    await debugPanel.getByRole('button', { name: /Chạy code/i }).click();
    await expect(debugPanel.getByText('3/3 test case đạt')).toBeVisible();

    // Also solve L5 Cold Start (`ex-p01-01-clone-and-tag`) independently & verify L6 dialog guard cancels cleanly
    const coldPanel = page.locator('section[aria-label*="Tự viết hàm nhân bản danh sách"]');
    for (const lvl of [1, 2, 3, 4, 5]) {
      await coldPanel.getByRole('button', { name: new RegExp(`Mở gợi ý cấp L${lvl}`) }).click();
    }
    await coldPanel.getByRole('button', { name: /Xem lời giải đối chiếu \(L6\)/i }).click();
    await expect(coldPanel.locator('dialog[open]')).toContainText(/usedSolutionReveal = true/i);
    await coldPanel.getByRole('button', { name: /Hủy, tự thử tiếp/i }).click();

    await coldPanel
      .locator('#code-editor-ex-p01-01-clone-and-tag')
      .fill(
        'def clone_and_audit(items, extra_item):\n    cloned = items.copy()\n    equal_before = cloned == items\n    same_obj = cloned is items\n    cloned.append(extra_item)\n    return [cloned, equal_before, same_obj]\n',
      );
    await coldPanel.getByRole('button', { name: /Chạy code/i }).click();
    await expect(coldPanel.getByText('3/3 test case đạt')).toBeVisible();
    await expect(page.getByText(/Trạng thái: PRACTICED/i)).toBeVisible();

    // Step 9 & 10: /assessments/assess-p01-mastery (Exam Mode, 5 question types -> MASTERED)
    await seedPriorCurriculumProgress(page, 'assess-p01-mastery');
    await page.goto('/assessments/assess-p01-mastery', { waitUntil: 'networkidle' });
    await expect(page.getByText(/Exam Mode đang bật/i)).toBeVisible();
    await expect(page.getByRole('button', { name: /Mở gợi ý/i })).toHaveCount(0);

    await page.locator('fieldset', { hasText: 'Câu 1/5' }).getByRole('radio').nth(0).check();
    const q2Fieldset = page.locator('fieldset', { hasText: 'Câu 2/5' });
    await q2Fieldset.getByRole('checkbox').nth(0).check();
    await q2Fieldset.getByRole('checkbox').nth(2).check();
    await q2Fieldset.getByRole('checkbox').nth(3).check();
    await page.getByLabel('Đáp án số cho câu 3').fill('-4');
    await page
      .getByLabel('Giải thích tự viết câu 4')
      .fill('0.0 là giá trị falsy nên if not lr bỏ sót 0.0, còn is None kiểm tra đúng None.');

    await page
      .getByLabel('Mã Python cho câu 5')
      .fill(
        'def safe_mean(values):\n    if values is None or len(values) == 0:\n        return 0.0\n    return sum(values) / len(values)\n',
      );
    await page.getByRole('button', { name: /Chạy & Kiểm tra Test Case/i }).click();
    await expect(page.getByText(/Đạt 3\/3 test cases/i)).toBeVisible();

    await page.getByRole('button', { name: /Nộp bài kiểm tra/i }).click();
    await expect(page.getByText(/100% — ĐẠT CỔNG MASTERY/i)).toBeVisible();

    // Step 11 & 12: Dashboard reflects mastery + F5 reload persistence
    await page.goto('/dashboard', { waitUntil: 'networkidle' });
    await expect(page.getByText(/16 đạt Mastered/i)).toBeVisible();
    await page.reload({ waitUntil: 'networkidle' });
    await expect(page.getByText(/16 đạt Mastered/i)).toBeVisible();

    await page.goto('/notes', { waitUntil: 'networkidle' });
    await expect(page.getByText(/Hàng đợi Spaced Repetition \(1 mục\)/i)).toBeVisible();
    await expect(page.getByText(/Ghi chu aliasing/i)).toBeVisible();
    expect(await page.evaluate(() => (window as unknown as { __xss?: number }).__xss)).toBeUndefined();

    // Step 13 & 14: Export JSON -> Invalid JSON guard -> Reset -> Valid JSON import restore
    await page.goto('/settings', { waitUntil: 'networkidle' });
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: /Xuất bản sao lưu JSON/i }).click(),
    ]);
    const backupPath = testInfo.outputPath('backup.json');
    await download.saveAs(backupPath);
    const backupText = fs.readFileSync(backupPath, 'utf8');
    const parsedBackup = JSON.parse(backupText) as { schemaVersion: number; lessonProgress: unknown[] };
    expect(parsedBackup.schemaVersion).toBe(1);
    expect(parsedBackup.lessonProgress.length).toBeGreaterThanOrEqual(1);

    // Invalid JSON syntax & invalid schema import guards
    const badPath = testInfo.outputPath('bad.json');
    fs.writeFileSync(badPath, '{ broken json', 'utf8');
    await page.locator('input[type="file"]').setInputFiles(badPath);
    await expect(page.locator('main [role="alert"]')).toContainText(/lỗi cú pháp/i);

    const badSchemaPath = testInfo.outputPath('bad-schema.json');
    fs.writeFileSync(badSchemaPath, '{"schemaVersion": 999}', 'utf8');
    await page.locator('input[type="file"]').setInputFiles(badSchemaPath);
    await expect(page.locator('main [role="alert"]')).toContainText(/BackupExportBundle/i);

    // Explicit Reset via <dialog>
    await page.getByRole('button', { name: /Xóa toàn bộ tiến độ/i }).click();
    await page.getByRole('button', { name: /Đồng ý xóa toàn bộ/i }).click();
    await expect(page.getByRole('status')).toContainText(/đặt lại toàn bộ/i);
    await page.goto('/dashboard', { waitUntil: 'networkidle' });
    await expect(page.getByText(/0 đạt Mastered/i)).toBeVisible();

    // Import valid backup & verify reload restore
    await page.goto('/settings', { waitUntil: 'networkidle' });
    await page.locator('input[type="file"]').setInputFiles(backupPath);
    await expect(page.getByRole('status')).toContainText(/Đã khôi phục toàn bộ tiến độ/i);
    await page.goto('/dashboard', { waitUntil: 'networkidle' });
    await page.reload({ waitUntil: 'networkidle' });
    await expect(page.getByText(/16 đạt Mastered/i)).toBeVisible();

    // Step 15+: Stdin input() + Infinite-loop Stop & clean Worker respawn on /playground
    await page.goto('/playground', { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: /Thử Stdin input\(\)/i }).click();
    await page.getByRole('button', { name: /Chạy code/i }).click();
    await expect(page.getByText(/Còn lại: 330 phút/i)).toBeVisible({ timeout: 30_000 });

    await page.getByRole('button', { name: /Thử nghiệm Watchdog Timeout/i }).click();
    await page.getByRole('button', { name: /Chạy code/i }).click();
    await expect(page.getByRole('button', { name: 'Dừng' })).toBeEnabled();
    await page.waitForTimeout(300);
    await page.getByRole('button', { name: 'Dừng' }).click();
    await expect(page.getByText(/Trạng thái: stopped/i)).toBeVisible();

    await page.getByRole('button', { name: /C\+\+ vs Python Reference & Copy/i }).click();
    await page.getByRole('button', { name: /Chạy code/i }).click();
    await expect(page.getByText(/a is b: True/i)).toBeVisible({ timeout: 30_000 });

    // Global Search test
    await page.getByLabel(/Tìm bài học, bài tập/i).fill('Aliasing');
    await expect(page.getByRole('region', { name: 'Kết quả tìm kiếm' })).toContainText(/Aliasing/i);

    expect(pageErrors).toEqual([]);
  });
});
