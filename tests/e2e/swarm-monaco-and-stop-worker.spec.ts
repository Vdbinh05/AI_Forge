import { test, expect } from '@playwright/test';

test.describe('Wave 6C — Real Monaco Slash Key Isolation, Dark Theme Sync & Exercise Stop Worker Recovery', () => {
  test('types `/` division inside Monaco without Global Search stealing focus, syncs vs-dark theme, and recovers cleanly after clicking Dừng on while True: pass', async ({
    page,
  }) => {
    test.setTimeout(120_000);
    const pageErrors: string[] = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    await page.goto('/practice/ex-p00-01-hello-budget', { waitUntil: 'networkidle' });

    // 1. Open Monaco Editor and type `x = 10 / 2` via real keyboard strokes -> `/` must go into Monaco, NOT Global Search!
    await page.getByRole('button', { name: 'Mở Monaco Editor' }).click();
    const monacoEditor = page.locator('.monaco-editor').first();
    await expect(monacoEditor).toBeVisible({ timeout: 25_000 });

    await monacoEditor.click({ position: { x: 80, y: 24 } });
    await page.keyboard.press('Control+A');
    await page.keyboard.press('Backspace');
    await page.keyboard.type('x = 10 / 2\nprint(int(x))', { delay: 20 });

    const globalSearchInput = page.locator('#global-curriculum-search');
    await expect(globalSearchInput).not.toBeFocused();
    await expect(globalSearchInput).toHaveValue('');

    // Verify switching to Dark Mode updates Monaco wrapper & theme (`vs-dark`)
    await page.getByRole('button', { name: 'Giao diện Tối' }).click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await expect(page.locator('[data-monaco-theme="vs-dark"]')).toBeVisible();
    await expect(page.locator('.monaco-editor.vs-dark').first()).toBeVisible();

    // Switch back to Plain Editor briefly to confirm exact `x = 10 / 2` text was captured
    await page.getByRole('button', { name: 'Dùng khung nhập nhanh' }).click();
    const plainTextarea = page.getByRole('textbox', { name: 'Trình soạn thảo mã Python' });
    await expect(plainTextarea).toHaveValue(/x = 10 \/ 2/);

    // 2. Run infinite loop `while True: pass` on the exercise page -> click Dừng -> verify clean termination & immediate `print(42)` + 3/3 recovery
    await plainTextarea.fill('while True:\n    pass\n');
    await page.getByRole('button', { name: 'Chạy code', exact: true }).click();

    const stopBtn = page.getByRole('button', { name: 'Dừng', exact: true });
    await expect(stopBtn).toBeEnabled({ timeout: 15_000 });
    await stopBtn.click();

    const resultRegion = page.getByRole('region', { name: 'Kết quả thực thi Python' });
    await expect(resultRegion).toContainText(/stopped/i, { timeout: 15_000 });

    // Immediately run valid code with `print(42)` + correct function solution on the respawned worker
    await plainTextarea.fill(
      [
        'print(42)',
        'def remaining_budget(spent_minutes):',
        '    return max(0, 420 - spent_minutes)',
      ].join('\n'),
    );
    await page.getByRole('button', { name: 'Chạy code', exact: true }).click();
    await expect(resultRegion).toContainText('42', { timeout: 60_000 });
    await expect(resultRegion).toContainText('3/3 test case đạt', { timeout: 60_000 });

    expect(pageErrors).toEqual([]);
  });
});
