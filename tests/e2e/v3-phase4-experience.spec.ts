import { expect, test } from '@playwright/test';

test('Phase 4 experience upgrades: 6 learning modes, untruncated 542-lesson reference search, and Lab 13 sqrt(d_k) toggle', async ({
  page,
}) => {
  const pageErrors: string[] = [];
  page.on('pageerror', (err) => pageErrors.push(err.message));

  // 1. 6 Learning Modes on /learn/lesson-p01-01
  await page.goto('/learn/lesson-p01-01', { waitUntil: 'networkidle' });
  const modeBar = page.getByRole('region', { name: '6 chế độ học tập' });
  await expect(modeBar).toBeVisible();
  await expect(modeBar.getByRole('link', { name: '4. Ôn tập SM-2' })).toHaveAttribute('href', '/notes');
  await expect(modeBar.getByRole('link', { name: /5\. Thi kiểm tra/ })).toHaveAttribute(
    'href',
    '/assessments/assess-p01-mastery',
  );
  await expect(modeBar.getByRole('link', { name: '6. Dự án thực chiến' })).toHaveAttribute('href', '/projects');

  await modeBar.getByRole('button', { name: '1. Học lý thuyết & Trace' }).click();
  await expect(page.locator('#lesson-section-practice')).toHaveCount(0);
  await expect(page.locator('#lesson-section-explanation')).toBeVisible();

  await modeBar.getByRole('button', { name: /3\. Tự luyện độc lập/ }).click();
  await expect(modeBar).toContainText('gợi ý bị khóa cho tới sau lần chạy thử đầu tiên');
  await expect(page.locator('#lesson-section-practice')).toBeVisible();

  await modeBar.getByRole('button', { name: 'Đầy đủ (Mặc định)' }).click();
  await expect(page.locator('#lesson-section-explanation')).toBeVisible();
  await expect(page.locator('#lesson-section-practice')).toBeVisible();

  // 2. Untruncated 542-item Reference Library Search & Honest Badges on /resources
  await page.goto('/resources', { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: /Thư viện tham khảo gốc/i }).click();
  await expect(page.locator('main')).toContainText('542 bài đọc tiếng Anh gốc');
  await expect(page.locator('main')).toContainText('UNREVIEWED_IMPORT');
  await expect(page.locator('#phase-chunk-select option').first()).toContainText('Upstream 00');

  await page.locator('#ref-library-search').fill('quantization');
  await expect(page.locator('main')).toContainText(/Kết quả tìm trên toàn bộ 542 bài \([1-9]\d* bài khớp\)/);

  // 3. Lab 13 Scaled Dot-Product Attention sqrt(d_k) toggle
  await page.goto('/labs/lab-13-attention', { waitUntil: 'networkidle' });
  await page.selectOption('#lab13-dk-select', '16');
  await expect(page.locator('main')).toContainText('Đang chia √16 = 4');
  await page.locator('#lab13-sqrt-scale').uncheck();
  await expect(page.locator('main')).toContainText('Đang TẮT chia √d_k: tích vô hướng tăng theo d_k=16 gây bão hòa Softmax!');
  await expect(page.locator('main')).toContainText('Không chia √d_k');

  expect(pageErrors).toEqual([]);
});
