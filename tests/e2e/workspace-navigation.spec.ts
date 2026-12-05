import { expect, test } from '@playwright/test';

test('mobile workspace prioritizes the next lesson and supports keyboard search and lesson navigation', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 780 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/dashboard');
  await expect(page.getByRole('link', { name: /^Học tiếp:/ })).toBeInViewport();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Bỏ qua thanh điều hướng' })).toBeFocused();

  const menu = page.getByRole('button', { name: 'Mở trình đơn điều hướng' });
  await page.keyboard.press('Tab');
  await expect(menu).toBeFocused();
  await page.keyboard.press('Enter');
  const drawer = page.getByRole('dialog', { name: 'Trình đơn điều hướng' });
  await expect(drawer.getByRole('link', { name: 'Bảng điều khiển' })).toHaveAttribute('aria-current', 'page');
  await page.keyboard.press('Escape');
  await expect(menu).toBeFocused();

  const search = page.getByRole('button', { name: 'Mở tìm kiếm' });
  await search.click();
  const input = page.getByRole('searchbox');
  await expect(input).toBeFocused();
  await input.fill('zqxwivuwkxf');
  await expect(page.getByText('Chưa có kết quả.', { exact: false })).toBeVisible();
  await input.press('Escape');
  await expect(search).toBeFocused();

  await search.click();
  await input.fill('PyTorch');
  const results = page.getByRole('region', { name: 'Kết quả tìm kiếm' });
  const firstResult = results.getByRole('link').first();
  await expect(firstResult).toBeVisible();
  const href = await firstResult.getAttribute('href');
  expect(href).toBeTruthy();
  await input.press('Enter');
  await expect(page).toHaveURL((url) => url.pathname === href);

  await page.goto('/learn/lesson-p01-01');
  await page.getByRole('navigation', { name: 'Mục lục bài học' }).getByRole('link', { name: 'Thực hành' }).click();
  await expect(page).toHaveURL(/#lesson-section-practice$/);
  await expect(page.getByRole('heading', { name: 'Thực hành L1–L5' })).toBeInViewport();

  await page.goto('/learn');
  await page.selectOption('#phase-filter', 'phase-07');
  await expect(page.getByRole('status')).toHaveText('8 bài');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});
