import { expect, test } from '@playwright/test';
import { seedPriorCurriculumProgress } from './curriculumFixture';

test('CV mastery supports preview and unlocks only after the Image Classifier milestones', async ({ page }) => {
  await page.goto('/settings');
  await expect(page.locator('#profile-name')).toBeVisible();
  await page.goto('/assessments');
  const assessment = page.locator('article').filter({ hasText: 'assess-p06-mastery' });
  await assessment.getByRole('link', { name: 'Xem thông tin cổng' }).click();
  await expect(page.getByRole('heading', { name: 'Xem trước bài kiểm tra' })).toBeVisible();
  await expect(page.getByRole('link', { name: /Portfolio Project 1/ })).toHaveAttribute('href', '/projects/proj-1-image-classifier');
  await expect(page.getByRole('button', { name: /Nộp bài kiểm tra/ })).toHaveCount(0);

  await seedPriorCurriculumProgress(page, 'assess-p06-mastery', 'p1-m3-train-amp-defense');
  await page.goto('/assessments/assess-p06-mastery');
  const prerequisitesPanel = page.getByRole('region', { name: 'Điều kiện tiên quyết' });
  await expect(prerequisitesPanel.getByRole('link', { name: /Portfolio Project 1/ })).toBeVisible();
  await expect(prerequisitesPanel.getByRole('link', { name: /Đóng gói Pipeline/ })).toHaveCount(0);
  await expect(page.getByRole('button', { name: /Nộp bài kiểm tra/ })).toHaveCount(0);

  await seedPriorCurriculumProgress(page, 'assess-p06-mastery');
  await page.reload();
  await expect(prerequisitesPanel).toHaveCount(0);
  await expect(page.getByRole('button', { name: /Nộp bài kiểm tra/ })).toBeEnabled();
  await expect(page.getByLabel('Mã Python cho câu 7')).toBeVisible();
});
