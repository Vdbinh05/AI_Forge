import { test, expect } from '@playwright/test';
import { seedPriorCurriculumProgress } from './curriculumFixture';

const SPOTCHECK_LESSONS = [
  '/learn/lesson-p03-03',
  '/learn/lesson-p06-05',
  '/learn/lesson-p07-04',
  '/learn/lesson-p08-05',
  '/learn/lesson-p10-01',
  '/learn/lesson-p10-05',
  '/learn/lesson-dsa-01',
  '/learn/lesson-eng-01',
];

const SPOTCHECK_ASSESSMENTS = [
  '/assessments/assess-p06-mastery',
  '/assessments/assess-dsa-mastery',
  '/assessments/assess-eng-mastery',
];

test.describe('Milestone 3 Integration & UX-M2-01..06 Browser Verification', () => {
  test('UX-M2-01..06 fixes verified on desktop & mobile Chromium', async ({ page }) => {
    const pageErrors: string[] = [];
    const consoleErrors: string[] = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/dashboard', { waitUntil: 'networkidle' });

    // UX-M2-03: Mobile hamburger trigger must stay hidden on 1440px desktop
    await expect(page.getByRole('button', { name: /Mở trình đơn điều hướng/i })).toBeHidden();

    // UX-M2-04: Theme toggle switches surface/button styling cleanly
    await page.getByRole('button', { name: /^Tối$|Giao diện Tối/i }).click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    const darkBg = await page
      .getByRole('button', { name: /^Sáng$|Giao diện Sáng/i })
      .evaluate((el) => getComputedStyle(el).backgroundColor);
    expect(darkBg).not.toBe('rgb(255, 255, 255)');
    await page.getByRole('button', { name: /^Sáng$|Giao diện Sáng/i }).click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');

    // UX-M2-02: /roadmap and /career render localized Vietnamese descriptions
    await page.goto('/roadmap', { waitUntil: 'networkidle' });
    await expect(page.getByRole('heading', { name: /Lộ trình học thích ứng/i })).toBeVisible();
    await expect(page.locator('main')).toContainText(/4\.600 phút trong 12 tuần đầu/i);
    await expect(page.locator('main')).toContainText(/Tuần 13 hoàn tất Image Classifier rồi mở cổng Computer Vision/i);
    await expect(page.locator('main')).not.toContainText(/Baseline FULL_STUDY initial 12 weeks/i);

    await page.goto('/career', { waitUntil: 'networkidle' });
    await expect(
      page.getByRole('heading', { name: /Trung tâm Nghề nghiệp & Portfolio/i }),
    ).toBeVisible();
    await expect(page.locator('main')).not.toContainText(/Active Landmark72-specific internship JD/i);

    // UX-M2-01 + UX-M2-05 + 21-item Diagnostic on /onboarding
    await page.goto('/onboarding', { waitUntil: 'networkidle' });
    await expect(page.locator('main')).toContainText('Câu 21/21');

    // diag-d5-2 options must render KaTeX (.katex), not raw $-\nabla L$
    const d5Fieldset = page.locator('fieldset', { hasText: 'Hình dạng Ma trận' });
    await expect(d5Fieldset.locator('label .katex').first()).toBeVisible();
    const d5LabelsText = await d5Fieldset.locator('label').allTextContents();
    expect(d5LabelsText.join(' ')).not.toContain('$-\\nabla L$');

    // diag-d2-2 options must render <code>, not raw backticks
    const d2Fieldset = page.locator('fieldset', { hasText: 'Python Slicing & Truthiness' });
    await expect(d2Fieldset.locator('label code').first()).toBeVisible();
    const d2LabelsText = await d2Fieldset.locator('label').allTextContents();
    expect(d2LabelsText.join(' ')).not.toContain('`');

    // Scroll down to bottom submit and verify UX-M2-05 scroll back to diagnostic result
    await page.getByRole('button', { name: /Nộp bài chẩn đoán/i }).scrollIntoViewIfNeeded();
    await page.getByRole('button', { name: /Nộp bài chẩn đoán/i }).click();
    await expect(page.getByLabel('Kết quả chẩn đoán đầu vào')).toBeVisible();
    await expect(page.getByLabel('Kết quả chẩn đoán đầu vào')).toBeInViewport();

    expect(pageErrors).toEqual([]);
    expect(consoleErrors).toEqual([]);
  });

  test('M3 125 lessons, 14 assessments, /practice, and 14 Track B English readings work cleanly', async ({
    page,
  }) => {
    const pageErrors: string[] = [];
    const consoleErrors: string[] = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });

    // /learn catalog shows 125/125 authored lessons and phase filtering works
    await page.goto('/learn', { waitUntil: 'networkidle' });
    await expect(page.locator('main')).toContainText('125/125');
    await page.selectOption('#phase-filter', 'phase-07');
    await expect(page.locator('main')).toContainText('lesson-p07-01');

    // Spot-check lessons across Phases 3-11, Track A (DSA), Track B (English) + M3-VETO-04 badge
    await page.goto('/learn/lesson-p01-01', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('main')).toContainText(
      /VIETNAMESE_AUTHORED.*0 HUMAN_REVIEWED/,
    );

    for (const url of SPOTCHECK_LESSONS) {
      const res = await page.goto(url, { waitUntil: 'domcontentloaded' });
      expect(res?.status(), `Failed loading ${url}`).toBe(200);
      await expect(page.locator('main h1')).toBeVisible();
      await expect(page.locator('main')).toContainText(
        /AI_TECHNICALLY_REVIEWED.*0 HUMAN_REVIEWED/,
      );
      const bodyText = await page.locator('main').innerText();
      expect(bodyText.length).toBeGreaterThan(200);
      expect(bodyText).not.toMatch(/\b(TODO|TBD|FIXME)\b/);
    }

    // /practice renders M3 exercise catalog (315 -> 317 after L5 COLD_START added to lesson-p05-05 & lesson-p05-10) + HIDDEN dynamic stdin check
    const practiceRes = await page.goto('/practice', { waitUntil: 'networkidle' });
    expect(practiceRes?.status()).toBe(200);
    await expect(page.locator('main')).toContainText('317');

    await page.goto('/practice/ex-p01-02-stdin-summary', { waitUntil: 'networkidle' });
    await page
      .locator('#code-editor-ex-p01-02-stdin-summary')
      .fill('print("Total: 355.0 min (5.9h)")\n');
    await page.getByRole('button', { name: /Chạy code/i }).click();
    // ex-p01-02-stdin-summary has 1 visible + 2 hidden test cases (dynamic stdin + 0-lesson edge case) = 3 total
    await expect(page.getByText('1/3 test case đạt')).toBeVisible({ timeout: 30_000 });

    await page
      .locator('#code-editor-ex-p01-02-stdin-summary')
      .fill(
        'lessons = int(input().strip())\nmins_per_lesson = float(input().strip())\ntotal = lessons * mins_per_lesson\nhours = total / 60\nprint(f"Total: {total:.1f} min ({hours:.1f}h)")\n',
      );
    await page.getByRole('button', { name: /Chạy code/i }).click();
    await expect(page.getByText('3/3 test case đạt')).toBeVisible({ timeout: 30_000 });

    // /assessments renders 14 gates and spot-check M3 assessments render Exam Mode questions
    const assessHubRes = await page.goto('/assessments', { waitUntil: 'networkidle' });
    expect(assessHubRes?.status()).toBe(200);
    await expect(page.locator('main')).toContainText('assess-p11-mastery');
    await expect(page.locator('main')).toContainText('assess-dsa-mastery');
    await expect(page.locator('main')).toContainText('assess-eng-mastery');

    for (const url of SPOTCHECK_ASSESSMENTS) {
      const res = await page.goto(url, { waitUntil: 'domcontentloaded' });
      expect(res?.status(), `Failed loading ${url}`).toBe(200);
      await expect(page.getByText(/Exam Mode đang bật/i)).toBeVisible();
      await expect(page.getByRole('heading', { name: 'Xem trước bài kiểm tra' })).toBeVisible();
      await expect(page.locator('main fieldset')).toHaveCount(0);
      await seedPriorCurriculumProgress(page, url.split('/').at(-1)!);
      await page.reload();
      await expect(page.locator('main fieldset').first()).toBeVisible();
    }

    // /english loads 14 weekly readings + 153 bilingual glossary entries + interactive comprehension check
    await page.goto('/english', { waitUntil: 'networkidle' });
    await expect(page.locator('main')).toContainText('153 thuật ngữ');
    await expect(page.locator('main')).toContainText('14 bài Track B');
    await page.getByLabel('Chọn bài đọc tiếng Anh Track B').selectOption('13');
    const firstOption = page.locator('input[type="radio"][name^="eng-"]').first();
    await firstOption.check();
    await page.getByRole('button', { name: /Kiểm tra hiểu bài/i }).first().click();
    await expect(page.locator('main')).toContainText(/Chính xác!|Chưa đúng\./);

    expect(pageErrors).toEqual([]);
    expect(consoleErrors).toEqual([]);
  });
});
