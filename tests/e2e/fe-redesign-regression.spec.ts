import { test, expect } from '@playwright/test';

test.describe('FE Redesign Regression Suite (Xưởng Học Lập Trình)', () => {
  test('1. /dashboard renders Fire Salamander, PageFoldBadge, zero Monaco/Pyodide requests, and collapsible rail', async ({
    page,
  }) => {
    const heavyCodeRequests: string[] = [];
    page.on('request', (req) => {
      if (/monaco|pyodide/i.test(req.url())) {
        heavyCodeRequests.push(req.url());
      }
    });

    await page.setViewportSize({ width: 1366, height: 768 });
    await page.goto('/dashboard', { waitUntil: 'networkidle' });

    await expect(page.getByRole('heading', { name: 'Bàn học' })).toBeVisible();
    await expect(page.locator('.study-notebook-sheet.page-fold-corner')).toBeVisible();
    await expect(page.locator('.page-fold-ribbon')).toHaveCount(1);
    await expect(page.locator('.study-salamander-slot img')).toBeVisible();
    expect(heavyCodeRequests).toEqual([]);

    // Collapsible desktop rail for coding focus
    const collapseBtn = page.getByRole('button', { name: 'Thu gọn thanh điều hướng' });
    await expect(collapseBtn).toBeVisible();
    await collapseBtn.click();
    await expect(page.locator('.workspace-shell')).toHaveAttribute('data-rail-collapsed', 'true');

    const expandBtn = page.getByRole('button', { name: 'Mở rộng thanh điều hướng' });
    await expandBtn.click();
    await expect(page.locator('.workspace-shell')).toHaveAttribute('data-rail-collapsed', 'false');
  });

  test('2. /practice/[exerciseId] supports Desktop Split IDE Focus Mode and Mobile 3-tab draft preservation', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1366, height: 768 });
    await page.goto('/practice/ex-p01-02-stdin-summary', { waitUntil: 'networkidle' });

    const problemPane = page.locator('.practice-problem-pane');
    const editor = page.getByRole('textbox', { name: 'Trình soạn thảo mã Python' });
    await expect(problemPane).toBeVisible();
    await expect(editor).toBeVisible();

    // Focus Editor hides problem pane to give 100% width to code
    await page.getByRole('button', { name: 'Tập trung code' }).click();
    await expect(problemPane).toHaveCount(0);
    await page.getByRole('button', { name: 'Hiện đề bài' }).click();
    await expect(problemPane).toBeVisible();

    // Mobile 360x800 3-tab switching preserves draft code & execution results without unmount
    await page.setViewportSize({ width: 360, height: 800 });
    const draftProgram = 'n = int(input())\nm = float(input())\nprint(f"Total: {n*m:.1f} min ({n*m/60:.1f}h)")';
    await editor.fill(draftProgram);
    await page.getByRole('button', { name: 'Chạy code', exact: true }).click();

    await page.getByRole('tab', { name: /Đề bài/i }).click();
    await expect(problemPane).toBeVisible();

    await page.getByRole('tab', { name: /Kết quả/i }).click();
    await expect(page.getByRole('region', { name: 'Kết quả thực thi Python' })).toContainText(
      '3/3 test case đạt',
    );

    await page.getByRole('tab', { name: 'Mã nguồn' }).click();
    await expect(editor).toHaveValue(draftProgram);

    const overflowPx = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(overflowPx).toBe(0);
  });
});
