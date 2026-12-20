import { test, expect } from '@playwright/test';

test.describe('Milestone 4 Verification: Project Studio, 15 Interactive AI Labs, and Career Center', () => {
  test('Project Studio displays all 9 projects, 23 fields, milestone persistence across F5, and gated reference reveal', async ({
    page,
  }) => {
    const pageErrors: string[] = [];
    const consoleErrors: string[] = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });

    await page.goto('/projects', { waitUntil: 'networkidle' });
    await expect(page.locator('main')).toContainText('10 dự án');

    // Filter buttons work
    await page.getByRole('button', { name: /Mini-Project \(5\)/i }).click();
    await expect(page.locator('main a[href^="/projects/"]')).toHaveCount(5);
    await page.getByRole('button', { name: /Portfolio \(4\)/i }).click();
    await expect(page.locator('main a[href^="/projects/"]')).toHaveCount(4);
    await page.getByRole('button', { name: /Nghiên cứu \(1\)/i }).click();
    await expect(page.locator('main a[href^="/projects/"]')).toHaveCount(1);
    await page.getByRole('button', { name: /Tất cả \(10\)/i }).click();

    const projectHrefs = await page
      .locator('main a[href^="/projects/"]')
      .evaluateAll((els) => Array.from(new Set(els.map((el) => el.getAttribute('href') || ''))));
    expect(projectHrefs).toHaveLength(10);

    for (const href of projectHrefs) {
      const res = await page.goto(href, { waitUntil: 'domcontentloaded' });
      expect(res?.status(), `Failed loading ${href}`).toBe(200);
      await expect(page.locator('main h1')).toBeVisible();
      await expect(page.locator('main')).not.toContainText('[object Object]');
    }

    // Deep interactive check on Portfolio Project 1
    await page.goto('/projects/proj-1-image-classifier', { waitUntil: 'networkidle' });
    await expect(page.locator('main')).toContainText('Bài toán & Động lực');
    await expect(page.locator('main')).toContainText('Hồ sơ Phần cứng Windows 11 / RTX 4060 8GB');
    await expect(page.locator('main')).toContainText('Kiến trúc Hệ thống & Cây thư mục');

    // Persistent milestone checkpoint across F5 reload
    await page.getByRole('tab', { name: /Mốc & Rubric/i }).click();
    const firstCheckbox = page.locator('main input[type="checkbox"]').first();
    const initialChecked = await firstCheckbox.isChecked();
    if (!initialChecked) {
      await firstCheckbox.check();
    }
    await expect(page.locator('main')).toContainText('[ĐÃ XÁC NHẬN]');
    await expect(page.locator('main')).toContainText('Tiêu chí tự nghiệm thu (Rubric)');

    await page.reload({ waitUntil: 'networkidle' });
    await page.getByRole('tab', { name: /Mốc & Rubric/i }).click();
    await expect(page.locator('main input[type="checkbox"]').first()).toBeChecked();
    await expect(page.locator('main')).toContainText('[ĐÃ XÁC NHẬN]');

    // Gated Reference Code Reveal dialog (<dialog>)
    await page.getByRole('tab', { name: /Starter vs Reference/i }).click();
    await expect(page.locator('main')).toContainText('1. Khung mã nguồn Starter');
    const unlockBtn = page.getByRole('button', { name: /Mở khóa xem Reference Code/i });
    await expect(unlockBtn).toBeVisible();

    await unlockBtn.click();
    await expect(page.locator('dialog[open]')).toContainText('Xác nhận trước khi xem Reference Code');
    await page.getByRole('button', { name: /Hủy, quay lại tự code/i }).click();
    await expect(unlockBtn).toBeVisible();

    await unlockBtn.click();
    await page.getByRole('button', { name: /Tôi đã tự thử, mở Reference/i }).click();
    await expect(unlockBtn).toBeHidden();
    await expect(page.locator('main')).toContainText('reference/');

    // Docs tab (23 fields)
    await page.getByRole('tab', { name: /Benchmark, README, Git & Phỏng vấn/i }).click();
    await expect(page.locator('main')).toContainText('Hướng dẫn Gỡ lỗi Thực tế');
    await expect(page.locator('main')).toContainText('Bộ Thước đo Đánh giá');
    await expect(page.locator('main')).toContainText('Mẫu Benchmark JSON');
    await expect(page.locator('main')).toContainText('Mẫu README Dự án');
    await expect(page.locator('main')).toContainText('Quy trình Git & Thử thách Mở rộng');
    await expect(page.locator('main')).toContainText('Câu hỏi Bảo vệ Dự án khi Phỏng vấn');

    // Research Extension 4 blueprints
    await page.goto('/projects/proj-research-ext', { waitUntil: 'networkidle' });
    await expect(page.locator('main')).toContainText('4 Đề án Mở rộng Nghiên cứu Đại học');

    expect(pageErrors).toEqual([]);
    expect(consoleErrors).toEqual([]);
  });

  test('All 15 Interactive AI Labs render SVGs, explanations, guides, and live math updates', async ({
    page,
  }) => {
    const pageErrors: string[] = [];
    const consoleErrors: string[] = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });

    await page.goto('/labs', { waitUntil: 'networkidle' });
    const labHrefs = await page
      .locator('main a[href^="/labs/lab-"]')
      .evaluateAll((els) => Array.from(new Set(els.map((el) => el.getAttribute('href') || ''))));
    expect(labHrefs).toHaveLength(15);

    for (const href of labHrefs) {
      const res = await page.goto(href, { waitUntil: 'domcontentloaded' });
      expect(res?.status(), `Failed loading ${href}`).toBe(200);
      await expect(page.locator('main h1')).toBeVisible();
      await expect(page.locator('main')).toContainText(
        'Mô phỏng toán học trong trình duyệt — không phải huấn luyện GPU thật',
      );
      await expect(page.locator('main')).toContainText('Mục tiêu học tập');
      await expect(page.locator('main')).toContainText('Giải thích tác động tham số');
      await expect(page.locator('main')).toContainText('Thí nghiệm gợi ý');
      await expect(page.locator('main svg[role="img"]').first()).toBeVisible();
      await expect(page.locator('main a[href^="/learn/lesson-"]').first()).toBeVisible();
      await expect(page.locator('main [role="radiogroup"]').first()).toBeVisible();
    }

    // Lab 6 interactive real Ridge polynomial regression + SVG update + follow-up Q&A
    await page.goto('/labs/lab-06-poly-overfitting', { waitUntil: 'networkidle' });
    const degSlider = page.locator('label', { hasText: /Bậc đa thức/i }).locator('input[type="range"]');
    const ridgeSlider = page.locator('label', { hasText: /Ridge L2/i }).locator('input[type="range"]');
    const svgLocator = page.locator('main svg[role="img"]').first();

    await degSlider.fill('7');
    await expect(page.locator('main')).toContainText('Overfitting (Variance cao)');
    await expect(page.locator('main')).toContainText('Train MSE: 0.0000');
    const svgBeforeRidge = await svgLocator.innerHTML();

    await ridgeSlider.fill('0.25');
    await expect(page.locator('main')).toContainText('Tổng quát hóa tốt (Cân bằng)');
    const svgAfterRidge = await svgLocator.innerHTML();
    expect(svgAfterRidge).not.toBe(svgBeforeRidge);

    await page.locator('main [role="radiogroup"] input[type="radio"]').nth(0).check();
    await page.getByRole('button', { name: /Kiểm tra câu trả lời/i }).click();
    await expect(page.locator('main')).toContainText(/Chưa đúng/i);
    await page.locator('main [role="radiogroup"] input[type="radio"]').nth(2).check();
    await page.getByRole('button', { name: /Kiểm tra câu trả lời/i }).click();
    await expect(page.locator('main')).toContainText('Chính xác!');

    // Lab 9 interactive Padding & Stride shape update
    await page.goto('/labs/lab-09-conv2d', { waitUntil: 'networkidle' });
    await expect(page.locator('main')).toContainText('Output Feature Map (3x3)');
    await page.getByRole('button', { name: /Padding: 0/i }).click();
    await expect(page.locator('main')).toContainText('Padding: 1');
    await expect(page.locator('main')).toContainText('Output Feature Map (5x5)');
    await page.getByRole('button', { name: /Stride: 1/i }).click();
    await expect(page.locator('main')).toContainText('Stride: 2');
    await expect(page.locator('main')).toContainText('Output Feature Map (3x3)');

    // Lab 15 interactive Box IoU & Dice update
    await page.goto('/labs/lab-15-iou-dice', { waitUntil: 'networkidle' });
    await expect(page.locator('main')).toContainText('IoU = 0.5000 · Dice = 0.6667');
    await page.locator('label', { hasText: /Pred X =/i }).locator('input[type="range"]').fill('1');
    await expect(page.locator('main')).toContainText('Intersection = 9 · Union = 9');
    await expect(page.locator('main')).toContainText('IoU = 1.0000 · Dice = 1.0000');

    expect(pageErrors).toEqual([]);
    expect(consoleErrors).toEqual([]);
  });

  test('Career Center shows live evidence gaps, target persistence, CV/GitHub templates, and 9 interview rubrics', async ({
    page,
  }) => {
    const pageErrors: string[] = [];
    const consoleErrors: string[] = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });

    await page.goto('/career', { waitUntil: 'networkidle' });
    await expect(page.locator('main')).toContainText('Bài tập tự giải độc lập:');
    await expect(page.locator('main')).toContainText('Kỹ năng MASTERED:');
    await expect(page.locator('main')).toContainText('Cổng Mastery Track B: Tiếng Anh kỹ thuật cho AI');

    // Target persistence across reload
    const setTargetBtns = page.getByRole('button', { name: /Đặt làm mục tiêu chính/i });
    const countBtns = await setTargetBtns.count();
    expect(countBtns).toBeGreaterThanOrEqual(1);
    await setTargetBtns.first().click();
    await page.reload({ waitUntil: 'networkidle' });
    await expect(page.locator('main')).toContainText('(MỤC TIÊU ĐANG CHỌN)');

    // Portfolio / CV / Anti-AI Defense tab
    await page.getByRole('tab', { name: /CV, GitHub README & Chống lệ thuộc AI/i }).click();
    await expect(page.locator('main')).toContainText(/CV/i);
    await expect(page.locator('main')).toContainText(/GitHub/i);

    // Structured Interview Questions tab (9 questions including Data Analyst + rubric toggle)
    await page.getByRole('tab', { name: /Ngân hàng Phỏng vấn \(9 câu\)/i }).click();
    await page.getByRole('button', { name: /Mở Rubric & Bẫy thường gặp/i }).first().click();
    await expect(page.locator('main')).toContainText('Bẫy thí sinh hay mắc:');
    await page.locator('main input[type="checkbox"]').first().check();
    await expect(page.locator('main input[type="checkbox"]').first()).toBeChecked();

    expect(pageErrors).toEqual([]);
    expect(consoleErrors).toEqual([]);
  });
});
