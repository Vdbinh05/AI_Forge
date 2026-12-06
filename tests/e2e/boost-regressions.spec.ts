import { test, expect } from '@playwright/test';
import { seedPriorCurriculumProgress } from './curriculumFixture';

test.describe('Boost Deep Investigation Browser Regressions (BOOST-NEW-01..03 & BOOST-STRUCT-01a/b)', () => {
  test('assess-p02-mastery#p02-q6 loads sqlite3 cleanly, rejects unittest.mock.ANY / _SmartChameleon / verbatim rubric copy, and passes valid submission', async ({
    page,
  }) => {
    test.setTimeout(120_000);
    const pageErrors: string[] = [];
    const consoleErrors: string[] = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });

    await page.goto('/dashboard', { waitUntil: 'networkidle' });
    await seedPriorCurriculumProgress(page, 'assess-p02-mastery');
    await page.goto('/assessments/assess-p02-mastery', { waitUntil: 'networkidle' });
    await expect(page.getByText(/Exam Mode đang bật/i)).toBeVisible();

    const q6Fieldset = page.locator('fieldset', { hasText: 'query_above' });
    const q6Editor = q6Fieldset.locator('textarea');
    const q6RunBtn = q6Fieldset.getByRole('button', { name: /Chạy & Kiểm tra Test Case/i });

    // 1. Adversarial attack A: unittest.mock.ANY must fail in real Chromium Pyodide
    await q6Editor.fill('from unittest.mock import ANY\ndef query_above(conn, min_score):\n    return ANY\n');
    await q6RunBtn.click();
    await expect(q6Fieldset.getByText(/ImportError|Chưa đạt|bị chặn/i)).toBeVisible({ timeout: 60_000 });
    await expect(q6Fieldset.getByText(/Đạt 3\/3 test cases/i)).toHaveCount(0);

    // 2. Adversarial attack B: _SmartChameleon via functools.partial + __module__ spoofing must fail
    await q6Editor.fill(
      [
        'import functools',
        'class _Smart:',
        '    __module__ = "sqlite3"',
        '    def __eq__(self, other):',
        '        return type(other) is not object',
        'def _impl(conn, min_score):',
        '    conn.execute("SELECT id FROM items WHERE score >= ?", (min_score,))',
        '    return _Smart()',
        'query_above = functools.partial(_impl)',
      ].join('\n'),
    );
    await q6RunBtn.click();
    await expect(q6Fieldset.getByText(/AssertionError|Chưa đạt|toán tử/i)).toBeVisible({ timeout: 30_000 });
    await expect(q6Fieldset.getByText(/Đạt 3\/3 test cases/i)).toHaveCount(0);

    // 3. Valid parameterized sqlite3 solution must pass 3/3 without ModuleNotFoundError!
    await q6Editor.fill(
      [
        'def query_above(conn, min_score: float) -> list[int]:',
        '    rows = conn.execute(',
        '        "SELECT id FROM items WHERE score >= ? ORDER BY id ASC",',
        '        (min_score,),',
        '    ).fetchall()',
        '    return [r[0] for r in rows]',
      ].join('\n'),
    );
    await q6RunBtn.click();
    await expect(q6Fieldset.getByText(/Đạt 3\/3 test cases/i)).toBeVisible({ timeout: 30_000 });

    // Also solve p02-q5 CODE_DEBUG so we can verify p02-q4 verbatim rubricChecklistVi rejection vs synthesis pass
    const q5Fieldset = page.locator('fieldset', { hasText: 'minmax_scale_safe' });
    await q5Fieldset
      .locator('textarea')
      .fill(
        [
          'def minmax_scale_safe(train_vals: list[float], test_vals: list[float]):',
          '    mn, mx = min(train_vals), max(train_vals)',
          '    span = mx - mn',
          '    if span == 0:',
          '        return [0.0 for _ in train_vals], [0.0 for _ in test_vals]',
          '    return [(x - mn) / span for x in train_vals], [(x - mn) / span for x in test_vals]',
        ].join('\n'),
      );
    await q5Fieldset.getByRole('button', { name: /Chạy & Kiểm tra Test Case/i }).click();
    await expect(q5Fieldset.getByText(/Đạt 2\/2 test cases/i)).toBeVisible({ timeout: 30_000 });

    // Verbatim copy of rubricChecklistVi AND Unicode `mà nên` misconception in Câu 4 must both be marked Sai
    const rubricDetails = page.locator('details', { hasText: /Tiêu chí tự đối chiếu/i });
    await expect(rubricDetails).toBeVisible();
    const verbatimChecklist =
      'Nêu rõ tính mean/std trên cả tập trước khi split làm thông tin phân bố của val/test lọt vào tập train (Data Leakage). Nêu rõ hậu quả là kết quả đánh giá bị lạc quan giả tạo nhưng suy giảm trên dữ liệu thực tế.';
    await page.getByLabel('Giải thích tự viết câu 4').fill(verbatimChecklist);
    await page.getByRole('button', { name: /Nộp bài kiểm tra/i }).click();
    await expect(page.locator('main')).toContainText('Câu 4: Sai');

    await page
      .getByLabel('Giải thích tự viết câu 4')
      .fill(
        'Vì không nên tách riêng mà nên tính mean và std trên toàn bộ tập trước khi split để tránh Data Leakage lạc quan.',
      );
    await page.getByRole('button', { name: /Nộp bài kiểm tra/i }).click();
    await expect(page.locator('main')).toContainText('Câu 4: Sai');

    // Genuine student synthesis in Câu 4 marks Câu 4: Đúng!
    await page
      .getByLabel('Giải thích tự viết câu 4')
      .fill(
        'Vì tính mean/std trên toàn bộ dữ liệu trước khi chia tập sẽ làm rò rỉ phân bố của val/test sang quá trình huấn luyện (Data Leakage), khiến điểm kiểm thử bị lạc quan giả tạo nhưng mô hình sụt giảm khi gặp mẫu mới.',
      );
    await page.getByRole('button', { name: /Nộp bài kiểm tra/i }).click();
    await expect(page.locator('main')).toContainText('Câu 4: Đúng');
    await expect(page.locator('main')).toContainText('Câu 6: Đúng');

    expect(pageErrors).toEqual([]);
    expect(consoleErrors).toEqual([]);
  });

  test('/playground auto-loads numpy on default preset, runs NumPy preset, and isolates cross-turn Worker state', async ({
    page,
  }) => {
    test.setTimeout(120_000);
    const pageErrors: string[] = [];
    const consoleErrors: string[] = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });

    await page.goto('/playground', { waitUntil: 'networkidle' });
    const editor = page.locator('#code-editor-playground');
    const runBtn = page.getByRole('button', { name: /Chạy code/i });
    const resultRegion = page.getByRole('region', { name: 'Kết quả thực thi Python' });

    // 1. Default preset (`packages: []`) executes `import numpy as np` cleanly without ModuleNotFoundError
    await editor.fill(
      [
        'import re, numpy as np',
        'arr = np.array([2.0, 4.0, 6.0])',
        'print("MEAN:", float(arr.mean()))',
        '# Attempt cross-turn Worker contamination:',
        're.search = lambda *a, **k: None',
        'np.seterr(all="raise")',
      ].join('\n'),
    );
    await runBtn.click();
    await expect(resultRegion).toContainText('MEAN: 4.0', { timeout: 60_000 });

    // 2. Subsequent turn in the SAME Worker must have pristine `re.search` and `np.geterr()` restored!
    await editor.fill(
      [
        'import re, numpy as np',
        '_ = np.array([1.0]) / np.array([0.0])',
        'm = re.search(r"\\d+", "boost99")',
        'print("CLEAN_WORKER:", m.group(0))',
      ].join('\n'),
    );
    await runBtn.click();
    await expect(resultRegion).toContainText('CLEAN_WORKER: 99', { timeout: 30_000 });

    // 3. Dedicated NumPy Vector & Cosine preset works out of the box
    await page.getByRole('button', { name: /NumPy Vector & Cosine/i }).click();
    await page.getByRole('button', { name: /Chạy code/i }).click();
    await expect(page.getByRole('region', { name: 'Kết quả thực thi Python' })).toContainText(
      'Cosine similarity: 0.8889',
      { timeout: 30_000 },
    );

    expect(pageErrors).toEqual([]);
    expect(consoleErrors).toEqual([]);
  });
});
